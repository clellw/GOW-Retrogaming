<template>
  <div ref="container" class="game-container">
    <canvas ref="canvas"></canvas>
    <div v-if="!battleStarted" class="battle-hint">Appuyez sur J pour tester le combat RPG</div>
  </div>
</template>

<script lang="ts">
import { defineComponent, onBeforeUnmount, onMounted, ref } from 'vue';
import { BattleInventory } from '@/classes/BattleInventory';
import { DebugSceneRPGBattle } from '@/scenes/DebugSceneRPGBattle';
import { PhysicsTestScene } from '@/scenes/PhysicsTestScene';

export default defineComponent({
  name: 'RetroGaming',
  setup() {
    const container = ref<HTMLDivElement | null>(null);
    const canvas = ref<HTMLCanvasElement | null>(null);
    const battleStarted = ref(false);
    const inventory = new BattleInventory();
    let game: PhysicsTestScene | DebugSceneRPGBattle | undefined;

    const startBattle = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() !== 'j' || battleStarted.value || !canvas.value || !container.value) return;
      event.preventDefault();
      const gameCanvas = canvas.value;
      const gameContainer = container.value;
      game?.dispose();
      game = new DebugSceneRPGBattle(gameCanvas, gameContainer, inventory, () => {
        game?.dispose();
        game = new PhysicsTestScene(gameCanvas);
        battleStarted.value = false;
      });
      battleStarted.value = true;
    };

    onMounted(() => {
      if (!canvas.value) throw new Error('Canvas de jeu introuvable.');
      game = new PhysicsTestScene(canvas.value);
      window.addEventListener('keydown', startBattle);
    });

    onBeforeUnmount(() => {
      window.removeEventListener('keydown', startBattle);
      game?.dispose();
    });

    return { container, canvas, battleStarted };
  }
});
</script>

<style scoped>
.game-container {
  position: relative;
  width: 100vw;
  height: 100vh;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
}

.battle-hint {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 16px;
  color: #fff;
  background: rgba(8, 13, 27, .88);
  font: 16px Arial, sans-serif;
}
</style>
