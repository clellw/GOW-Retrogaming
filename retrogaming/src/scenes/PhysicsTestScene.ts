import { MtrvaniaGrid } from "@/classes/MtrvaniaGrid";
import {Scene, Engine, FreeCamera, Vector3, HemisphericLight, MeshBuilder, SpriteManager, Texture, Sprite, ExecuteCodeAction, ActionManager, Material, StandardMaterial, Color3, Color4, int} from "@babylonjs/core"

export class PhysicsTestScene {

    scene: Scene;
    engine: Engine;
    camera: FreeCamera;
    player!: Sprite;
    speed: Vector3 = new Vector3(0, 0, 0);
    grounded = true;
    curAnimation = "Idle";
    prevAnimation = "";

    // Constants for display
    UNIT: int = 16;
    SCALE: int = 10;
    CAMERA_DISTANCE: int = 10;
    DEAD_ZONE = { x: 2*this.SCALE, y: 1*this.SCALE };
    ANIMATION_SPEED: int = 100;
    // Constants for physics
    WALK_SPEED: int = 3;
    GRAVITY: int = 3;
    MAX_FALL_SPEED: int = 5;
    JUMP_FORCE: int = 10;
    // To keep track of the keys pressed or released
    keyStatus: { [key: string]: boolean } = { arrowup: false, arrowdown: false, arrowleft: false, arrowright: false };

    constructor(private canvas:HTMLCanvasElement) {
        this.engine = new Engine(this.canvas, true);
        this.engine.maxFPS = 30;
        this.scene = new Scene(this.engine);
        this.CreateMap();
        this.CreatePlayer();
        this.camera = new FreeCamera("Camera", new Vector3(this.player.position.x, this.player.position.y, -this.CAMERA_DISTANCE * this.SCALE), this.scene);
        //this.InitializeCamera(); // Useless ?
        this.KeyManager();
        this.GameLoop();
        this.engine.runRenderLoop(()=> {
            this.scene.render();
        })
    }

    InitializeCamera(): void {
        this.camera.setTarget(this.player.position);
    }

    UpdateCamera(): void {
        // Difference of x and y positions betwwen the camera and the player
        const diff = {x:  this.camera.position.x - this.player.position.x, y: this.camera.position.y - this.player.position.y};
        // Update the camera position only if the player is outside of the dead zone
        if (Math.abs(diff.x) >= this.DEAD_ZONE.x) {
            if (diff.x < 0) this.camera.position.x = this.player.position.x - this.DEAD_ZONE.x;
            else this.camera.position.x = this.player.position.x + this.DEAD_ZONE.x;
        }
        if (Math.abs(diff.y) >= this.DEAD_ZONE.y) {
            if (diff.y < 0) this.camera.position.y = this.player.position.y - this.DEAD_ZONE.y;
            else this.camera.position.y = this.player.position.y + this.DEAD_ZONE.y;
        }
    }

    CreateMap(): void {
        // Creation of the draft
        const draft: string[][] = [
        ["soil", "void", "soil", "soil", "soil", "void", "void", "void", "void", "void"],
        ["void", "void", "void", "void", "void", "void", "void", "void", "void", "void"],
        ["soil", "soil", "soil", "soil", "soil", "void", "void", "void", "void", "void"],
        ["soil", "void", "soil", "soil", "soil", "void", "void", "void", "void", "void"],
        ["soil", "soil", "soil", "soil", "soil", "void", "void", "void", "void", "void"],
        ["void", "soil", "void", "void", "void", "void", "void", "void", "void", "void"]];
        // Creation of the grid
        const mtrGrid = new MtrvaniaGrid(this.UNIT, this.SCALE, this.scene, draft);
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
        this.player.position = new Vector3(0, -3*this.SCALE, 0);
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
        // Check if grounded
        if (this.player.position.y <= this.SCALE) {
            this.grounded = true;
            this.speed.y = 0;
        }
        else this.grounded = false;
        // Cancel any movement if the player is crouching
        if (this.IsPressed("arrowdown") && this.grounded) this.speed.x = 0;
        // Jump if arrowup is pressed and the player is grounded
        if (this.IsPressed("arrowup") && this.grounded) this.speed.y = this.JUMP_FORCE;
        // Reduce vertical speed if the player is not grounded
        else if (!this.grounded) this.speed.y = Math.max(this.speed.y - this.GRAVITY, -this.MAX_FALL_SPEED);
    }

    UpdatePlayerAnimation(): void {
        // Set the animation that will play
        if (this.IsPressed("arrowdown") && this.grounded) this.curAnimation = "Crouch";
        else if (this.speed.x === 0) this.curAnimation = "Idle";
        else this.curAnimation = "Walk";
        // Vertical animations overrides horizontal ones
        if (this.speed.y > 0 || (this.speed.y === 0 && !this.grounded)) this.curAnimation = "Jump";
        else if (this.speed.y < 0) this.curAnimation = "Fall";

        // Reverses the animation if needed
        const side = this.player.invertU;
        if (this.IsPressed("arrowleft")) this.player.invertU = true;
        else if (this.IsPressed("arrowright")) this.player.invertU = false;
        const reflect = this.player.invertU !== side;

        if ((this.curAnimation !== this.prevAnimation) || reflect) {
            this.prevAnimation = this.curAnimation;
            switch (this.curAnimation) {
                case "Idle":
                    this.player.playAnimation(0, 3, true, this.ANIMATION_SPEED*6);
                    break;
                case "Walk":
                    this.player.playAnimation(4, 7, true, this.ANIMATION_SPEED*2);
                    break;
                case "Crouch":
                    this.player.playAnimation(8, 26, true, this.ANIMATION_SPEED);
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
            this.UpdateCamera();
        });
        
    }

    dispose(): void {
        this.engine.stopRenderLoop();
        this.scene.dispose();
        this.engine.dispose();
    }
}