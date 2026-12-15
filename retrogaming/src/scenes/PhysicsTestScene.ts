import {Scene, Engine, FreeCamera, Vector3, HemisphericLight, MeshBuilder, SpriteManager, Texture, Sprite, ExecuteCodeAction, ActionManager, Material, StandardMaterial, Color3, Color4, int} from "@babylonjs/core"

export class PhysicsTestScene {

    scene: Scene;
    engine: Engine;
    camera: FreeCamera;
    player!: Sprite;
    speed: Vector3 = new Vector3(0, 0, 0);
    curAnimation = "Idle";
    prevAnimation = "";

    UNIT: int = 16;
    SCALE: int = 5;
    ANIMATION_SPEED: int = 100;
    WALK_SPEED: int = 1;
    keyStatus: { [key: string]: boolean } = { arrowup: false, arrowdown: false, arrowleft: false, arrowright: false };

    constructor(private canvas:HTMLCanvasElement) {
        this.engine = new Engine(this.canvas, true);
        this.engine.maxFPS = 30;
        this.scene = new Scene(this.engine);
        this.camera = new FreeCamera("Camera", new Vector3(0, 0, -6 * this.SCALE), this.scene);
        this.CreateMap();
        this.CreatePlayer();
        this.InitializeCamera(); // Useless ?
        this.CreateLight(); // Useless ?
        this.KeyManager();
        this.GameLoop();
        this.engine.runRenderLoop(()=> {
            this.scene.render();
        })
    }

    InitializeCamera(): void {
        this.camera.setTarget(this.player.position);
    }

    UpdateCamera(pos: Vector3): void {
        this.camera.position.x = pos.x;
        this.camera.position.y = pos.y;
    }

    CreateMap(): void {
        const blockManager = new SpriteManager(
            "tileManager",
            "./sprites/mtrvania/soil-block.png",
            1024, // max number of sprites
            {width: this.UNIT, height: this.UNIT}, // Pixel size of each sprite
            this.scene,
            0,
            Texture.NEAREST_SAMPLINGMODE // To avoid blur if any zoom occurs
        );
        
        // Creation of the grid of blocks
        const grid: number[][] = [];
        const  gridWidth = 10;
        const  gridHeight = 5;

        for(let x = -gridWidth; x <= gridWidth; x++) {
            for(let y = -gridHeight; y <= gridHeight; y++) {
                if (y === -1) {
                    const tile = new Sprite(`tile.` + x + "." + y, blockManager);
                    tile.position.x = x*this.SCALE;
                    tile.position.y = y*this.SCALE;
                    tile.width = this.SCALE;
                    tile.height = this.SCALE;
                    grid.push([x, y]);
                }
            }
        }
    }

    CreatePlayer(): void {
        //importing the sprites for the player
        const PlayerManager = new SpriteManager(
            'PlayerManager',
            './sprites/mtrvania/mb.png',
            1, //Only one sprite for the player
            this.UNIT,
            this.scene,
            0,
            Texture.NEAREST_SAMPLINGMODE  // To avoid blur if any zoom occurs
        );
        this.player = new Sprite('player', PlayerManager)
        this.player.width = this.SCALE;
        this.player.height = this.SCALE;
        this.player.position = new Vector3(0,0,0)
    }

    CreateLight(): void {
        const hemiLight = new HemisphericLight(
            "hemiLight",
            new Vector3(0, 0, 0),
            this.scene
        );
        hemiLight.intensity = 0.5;
    }

    KeyManager(): void {
        this.scene.actionManager = new ActionManager(this.scene);
        // Register if key is pressed
        this.scene.actionManager.registerAction(new ExecuteCodeAction
            (ActionManager.OnKeyDownTrigger, (event) => {
                let key = event.sourceEvent.key;
                if (key !== "Shift") {
                    key = key.toLowerCase();
                }
                if (key in this.keyStatus) {
                    this.keyStatus[key as keyof typeof this.keyStatus] = true;
                }
            })
        );
        // Register if key is released
        this.scene.actionManager.registerAction(new ExecuteCodeAction
            (ActionManager.OnKeyUpTrigger, (event) => {
                let key = event.sourceEvent.key;
                if (key !== "Shift") {
                    key = key.toLowerCase();
                }
                if (key in this.keyStatus) {
                    this.keyStatus[key as keyof typeof this.keyStatus] = false;
                }
            })
        );
    }

    IsPressed(key: string): boolean {
        return this.keyStatus[key as keyof typeof this.keyStatus];
    }

    UpdatePosition(object: Vector3, xs: number, ys: number, zs?: number): void {
        object.x += xs;
        object.y += ys;
        if (zs !== undefined) object.z += zs;
    }

    UpdatePlayerState(): void {
        // Update and apply the speed and position of the player
        this.UpdateHorizontalPlayerSpeed();
        this.UpdateVerticalPlayerSpeed();
        this.UpdatePosition(this.player.position, this.speed.x, this.speed.y);

        // Update and apply the animation of the player
        this.UpdatePlayerAnimation();
    }

    UpdateHorizontalPlayerSpeed(): void {
        if (this.IsPressed("arrowleft") && this.IsPressed("arrowright")) this.speed.x = 0;
        else if (this.IsPressed("arrowleft")) this.speed.x = - this.WALK_SPEED;
        else if (this.IsPressed("arrowright")) this.speed.x = this.WALK_SPEED;
        else this.speed.x = 0;
    }

    UpdateVerticalPlayerSpeed(): void {
        return;
    }

    UpdatePlayerAnimation(): void {
        // Set the animation that will play
        if (this.speed.x === 0) this.curAnimation = "Idle";
        else this.curAnimation = "Walk";
        if (this.speed.y < 0) this.curAnimation = "Jump";
        else if (this.speed.y > 0) this.curAnimation = "Fall";

        // Reverses the animation if needed
        if (this.speed.x < 0) this.player.invertU = true;
        else if (this.speed.x > 0) this.player.invertU = false;

        if (this.curAnimation !== this.prevAnimation) {
            this.prevAnimation = this.curAnimation;
            switch (this.curAnimation) {
                case "Idle":
                    this.player.playAnimation(0, 3, true, this.ANIMATION_SPEED*6);
                    break;
                case "Walk":
                    this.player.playAnimation(4, 7, true, this.ANIMATION_SPEED*2);
                    break;
                case "Jump":
                    this.player.playAnimation(27, 30, true, this.ANIMATION_SPEED*4);
                    break;
                case "Fall":
                    this.player.playAnimation(31, 4, true, this.ANIMATION_SPEED*4);
                    break;
            }
        }
    }

    GameLoop(): void {
        this.scene.onBeforeRenderObservable.add(() => {
            this.UpdatePlayerState();
            this.UpdateCamera(this.player.position);
        });
        
    }
}