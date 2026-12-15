<template>

<canvas></canvas>

</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { PhysicsTestScene } from '@/scenes/PhysicsTestScene';

export default defineComponent({
  name: 'RetroGaming',
  mounted(){
    const canvas = document.querySelector("canvas")!;
    new PhysicsTestScene(canvas);
  }
});
</script>

<!-- Add "scoped" attribute to limit CSS to this component only -->
<style scoped>

canvas {
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
}

</style>
