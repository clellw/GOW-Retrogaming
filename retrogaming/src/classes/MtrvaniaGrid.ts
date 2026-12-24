import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Scene } from "@babylonjs/core/scene";
import { SpriteManager, Sprite } from "@babylonjs/core/Sprites";

import {MtrvaniaBlock} from "./MtrvaniaBlock";
import {MtrvaniaBlockType} from "./MtrvaniaBlockType";

export class MtrvaniaGrid {
    public grid: MtrvaniaBlock[][] = [];
    public blockManager: SpriteManager;
    
    constructor(unit: number, scale: number, scene: Scene, draft: string[][]) {
        const height = draft.length;
        const width = draft[0].length;
        // Initializing the grid with correct width and height
        for (let i=0; i < height; i++) {
            this.grid.push([]);
            for (let j=0; j < width; j++) this.grid[i].push();
        }

        // Initializing the sprite manager
        this.blockManager = new SpriteManager(
                "tileManager",
                "./sprites/mtrvania/blockV2.png",
                10000, // max number of sprites
                {width: unit, height: unit}, // Pixel size of each sprite
                scene,
                0,
                Texture.NEAREST_SAMPLINGMODE // To avoid blur if any zoom occurs
            );

        // Filling the grid with the correct Metroidvania Blocks
        for(let x = 0; x < width; x++) {
            for(let y = 0; y < height; y++) {
                if (draft[y][x] !== "void") {
                    const block = MtrvaniaBlockType.allTypes[draft[y][x]];
                    // Adding the block to the grid
                    this.grid[y][x] = block;
                    // Display of the block
                    const tile = new Sprite(`tile.` + x + "." + y, this.blockManager);
                    // Determining the right variant of the block
                    const variant = this.selectVariant(x, y, draft);
                    // Switch to the right sprite
                    tile.playAnimation(0, 16*block.sprite + variant, false, 0);
                    // Placement and scaling
                    tile.position.x = x*scale;
                    tile.position.y = -y*scale;
                    tile.width = scale;
                    tile.height = scale;
                }
            }
        }
        console.log(this.grid);
    }

    selectVariant(x: number, y: number, draft: string[][]): number {
        const type = draft[y][x];
        let variant = 0;
        if (y < draft.length-1) {
            switch (draft[y+1][x]) {
                case type:
                    variant += 1;
                    break;
            }
        }
        if (y > 0) {
            switch (draft[y-1][x]) {
                case type:
                    variant += 2;
                    break;
            }
        }
        if (x < draft[0].length-1) {
            switch (draft[y][x+1]) {
                case type:
                    variant += 4;
                    break;
            }
        }
        if (x > 0) {
            switch (draft[y][x-1]) {
                case type:
                    variant += 8;
                    break;
            }
        }
        return variant;
    }
}