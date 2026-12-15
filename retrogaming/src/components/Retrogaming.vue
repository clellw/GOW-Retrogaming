<template>

<canvas></canvas>

</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { DebugSceneSlide } from '@/scenes/DebugSceneSlide';

export default defineComponent({
  name: 'RetroGaming',
  mounted(){
    const canvas = document.querySelector("canvas")!;
    new DebugSceneSlide(canvas);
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
