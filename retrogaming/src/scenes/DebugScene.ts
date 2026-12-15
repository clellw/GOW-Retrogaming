import {Scene, Engine, FreeCamera, Vector3, HemisphericLight, MeshBuilder, SpriteManager, Texture, Sprite, ExecuteCodeAction, ActionManager, Material, StandardMaterial, Color3, Color4} from "@babylonjs/core"

export class DebugScene {

    scene: Scene;
    engine: Engine;

    State: string;
    player!: Sprite;

    constructor(private canvas:HTMLCanvasElement) {
        this.engine = new Engine(this.canvas, true);
        this.engine.maxFPS = 60;
        this.scene = this.CreateScene();
        this.State = "idle";

        this.MovementSystem();

        this.engine.runRenderLoop(()=> {
            this.scene.render();
        })


    }

    CreateScene(): Scene {
        const scene = new Scene(this.engine);

        

        return scene;
    }

    MovementSystem(): void {

        const boxMaterial = new StandardMaterial("mat")
        boxMaterial.diffuseColor = new Color3(1,0,0);
        boxMaterial.wireframe = true;
        const boxMaterial2 = new StandardMaterial("mat")
        boxMaterial2.diffuseColor = new Color3(0,0,1);
        boxMaterial2.wireframe = true;

        const tileManager = new SpriteManager(
            "tileManager",
            "./sprites/tiletestseat-20-14.png",
            10000, // max number of sprites
            {width: 20, height: 14},
            this.scene,
            0,
            Texture.NEAREST_SAMPLINGMODE
        );
        
        
        const tileoffsety = -0.125;

        const cameraoffsetz = -6;

        /*
        
        const tile = new Sprite(`tile`, tileManager);
        const tile2 = new Sprite(`tile2`, tileManager);


        tile.position.x = 0.6;
        tile.position.y = 0.4 + tileoffsety;
        tile.position.z = 4;
        tile.width = 0.612;
        tile.height = 0.408;
        
        tile2.position.x = 0.6;
        tile2.position.y = 0 + tileoffsety;
        tile2.position.z = 4;
        tile2.width = 0.612;
        tile2.height = 0.408;*/
        
        const TILE_X = 0.625, TILE_Y = 0.4375;

        
        const grid: number[][] = [];
        const  gridSize = 5;

        for(let x = -gridSize; x < gridSize+1; x++) {
            for(let y = -gridSize; y < gridSize; y++) {
                grid.push([x, y]);
                
                const tile = new Sprite(`tile.` + x + "." + y, tileManager);

                tile.position.x = TILE_X*x;
                tile.position.y = TILE_Y*y + tileoffsety;
                tile.width = TILE_X;
                tile.height = TILE_Y;
            }
        }

        
        const RoomManager = new SpriteManager(
            "RoomManager",
            "./sprites/tiletestlargeroom.png",
            10000, // max number of sprites
            {width: 260, height: 168},
            this.scene,
            0,
            Texture.NEAREST_SAMPLINGMODE
        );

        
        const roomofsety = 0.0943;

        
        const room = new Sprite('room', RoomManager);
        
        room.position.x = 0;
        room.position.y = TILE_Y*-12 + roomofsety;
        room.width = TILE_X*13;
        room.height = TILE_Y*12;

        /*
        let i = false;
        for(let x = -0.6*gridSize; x < 0.6*gridSize+0.6; x+=0.6) {
            for(let y = -0.4*gridSize; y < 0.4*gridSize+0.4; y+=0.4) {
                grid.push([x, y]);
                const box = MeshBuilder.CreateBox("box", {width: 0.6, height: 0.4, depth: 0.2}, this.scene)
                if(i) box.material = boxMaterial;
                else box.material = boxMaterial2;
                i = !i;
                box.position = new Vector3(x, y, 4);
            }
        }
        */

        
        //importing the sprites for the character
        const PlayerManager = new SpriteManager(
            'PlayerManager',
            './sprites/seiya-walk.png',
            1,
            32,
            this.scene,
            0,
            Texture.NEAREST_SAMPLINGMODE
        );
        
        this.player = new Sprite('player', PlayerManager)

        
        this.player.position = new Vector3(0,0,0)
        this.player.playAnimation(0, 0, false, 10);

        
        
        //importing the sprites for the character
        const PNGManager = new SpriteManager(
            'PNGManager',
            './sprites/reimei-walk.png',
            1,
            32,
            this.scene,
            0,
            Texture.NEAREST_SAMPLINGMODE
        );
        
        const reimei = new Sprite('reimei', PNGManager)

        
        reimei.position = new Vector3(TILE_X,TILE_Y,0)
        reimei.playAnimation(12, 12, false, 10);
        
        
        const sideCamera = new FreeCamera("SideCamera", new Vector3(0, 0, cameraoffsetz), this.scene);
        sideCamera.setTarget(this.player.position);

        const hemiLight = new HemisphericLight(
            "hemiLight",
            new Vector3(0, 0, 0),
            this.scene
        );

        hemiLight.intensity = 0.5;

        
        const keyStatus: { [key: string]: boolean } = { arrowup: false, arrowdown: false, arrowleft: false, arrowright: false };

        let animationPlaying = -1;
        let previousAnimation = -1;
        let foot = true;

        this.scene.actionManager = new ActionManager(this.scene);
        
        this.scene.actionManager.registerAction(new ExecuteCodeAction
            (ActionManager.OnKeyDownTrigger, (event) => {
                let key = event.sourceEvent.key;
                console.log(key);
                if (key !== "Shift") {
                    key = key.toLowerCase();
                }
                if (key in keyStatus) {
                    keyStatus[key as keyof typeof keyStatus] = true;
                }
            })
        );
        this.scene.actionManager.registerAction(new ExecuteCodeAction
            (ActionManager.OnKeyUpTrigger, (event) => {
                let key = event.sourceEvent.key;
                if (key !== "Shift") {
                    key = key.toLowerCase();
                }
                if (key in keyStatus) {
                    keyStatus[key as keyof typeof keyStatus] = false;
                }
            })
        );

        const STEP_X = TILE_X/20, STEP_Y = TILE_Y/20;
        let target = 0;

        this.scene.onBeforeRenderObservable.add(() => {
            const pos = this.player.position;

            if ((keyStatus.arrowdown || keyStatus.arrowright || keyStatus.arrowleft || keyStatus.arrowup)
                && animationPlaying == -1) {

                if (keyStatus.arrowdown)       { animationPlaying = 0;  target = Math.round(pos.y / TILE_Y - 1) * TILE_Y; }
                else if (keyStatus.arrowright) { animationPlaying = 4;  target = Math.round(pos.x / TILE_X + 1) * TILE_X; }
                else if (keyStatus.arrowleft)  { animationPlaying = 8;  target = Math.round(pos.x / TILE_X - 1) * TILE_X; }
                else if (keyStatus.arrowup)    { animationPlaying = 12; target = Math.round(pos.y / TILE_Y + 1) * TILE_Y; }
                previousAnimation = animationPlaying;

                (foot)
                    ? this.player.playAnimation(animationPlaying, animationPlaying + 2, false, 160)
                    : this.player.playAnimation(animationPlaying + 2, animationPlaying + 3, false, 160,
                        () => this.player.playAnimation(previousAnimation, previousAnimation, false, 160));

                foot = !foot;
            }

            switch (animationPlaying) {
                case 0:
                    pos.y = Math.max(pos.y - STEP_Y, target);
                    if (pos.y === target) animationPlaying = -1;
                    break;
                case 12:
                    pos.y = Math.min(pos.y + STEP_Y, target);
                    if (pos.y === target) animationPlaying = -1;
                    break;
                case 4:
                    pos.x = Math.min(pos.x + STEP_X, target);
                    if (pos.x === target) animationPlaying = -1;
                    break;
                case 8:
                    pos.x = Math.max(pos.x - STEP_X, target);
                    if (pos.x === target) animationPlaying = -1;
                    break;
            }

            sideCamera.position.x = pos.x;
            sideCamera.position.y = pos.y;
        });
    }
}