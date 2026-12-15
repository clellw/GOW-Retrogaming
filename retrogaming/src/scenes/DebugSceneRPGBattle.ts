import { rpgBattleData } from "@/classes/rpgBattleData";
import {Scene, Engine, FreeCamera, Vector3, HemisphericLight, MeshBuilder, SpriteManager, Texture, Sprite, ExecuteCodeAction, ActionManager, Material, StandardMaterial, Color3, Color4} from "@babylonjs/core"

export class DebugSceneRPGBattle {

    scene: Scene;
    engine: Engine;

    battleData: rpgBattleData;
    battleState: string;

    constructor(private canvas:HTMLCanvasElement) {
        this.engine = new Engine(this.canvas, true);
        this.engine.maxFPS = 60;
        this.scene = this.CreateScene();
        this.battleState = "IDLE";

        
        this.battleData = new rpgBattleData();

        this.battlePreparations();

        this.engine.runRenderLoop(()=> {
            this.scene.render();
        })


    }

    CreateScene(): Scene {
        const scene = new Scene(this.engine);

        return scene;
    }

    battlePlacements = [
        new Vector3(-1, 0.4, 0),
        new Vector3(-1.5, -0.1, 0)
    ]

    battlePreparations(): void {
        const cameraoffsetz = -4;
        const sideCamera = new FreeCamera("SideCamera", new Vector3(0, 0, cameraoffsetz), this.scene);

        //Placement of the battle elements
        let actorNumber = 0;

        this.battleData.actors.map(actor => {
            const actorSpriteManager = new SpriteManager(
            'actorSpriteManager',
            './sprites/rpg/' + actor.name + '-battle-idle.png',
            1,
            64,
            this.scene,
            0,
            Texture.NEAREST_SAMPLINGMODE
        );
        
        const actorSprite = new Sprite('player', actorSpriteManager)

        
        actorSprite.position = this.battlePlacements[actorNumber]
        actorSprite.playAnimation(0, 9, true, 100);

        actorNumber++
        })
    }
}