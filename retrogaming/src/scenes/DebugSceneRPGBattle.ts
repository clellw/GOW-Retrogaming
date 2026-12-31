import {
    ActionManager,
    Color3,
    Color4,
    DynamicTexture,
    Engine,
    ExecuteCodeAction,
    FreeCamera,
    HemisphericLight,
    MeshBuilder,
    Scene,
    Sprite,
    SpriteManager,
    StandardMaterial,
    Texture,
    Vector3
} from "@babylonjs/core";
import { BattleAction, BattleSide, rpgBattleData } from "@/classes/rpgBattleData";
import { BattleInventory, InventoryItem } from "@/classes/BattleInventory";
import { special } from "@/classes/special";
import { statCharacters } from "@/classes/statCharacters";

type MenuMode = "main" | "specials" | "items" | "targets";

interface MenuOption {
    label: string;
    action: () => void;
    description?: string;
}

export class DebugSceneRPGBattle {
    public scene: Scene;
    public engine: Engine;
    public battleData: rpgBattleData;

    private readonly overlay: HTMLDivElement;
    private readonly styleElement: HTMLStyleElement;
    private readonly menuElement: HTMLElement;
    private readonly logElement: HTMLDivElement;
    private readonly statusElement: HTMLDivElement;
    private readonly promptElement: HTMLDivElement;
    private readonly descriptionElement: HTMLDivElement;
    private readonly optionsElement: HTMLDivElement;
    private readonly keyHandler: (event: KeyboardEvent) => void;
    private mode: MenuMode = "main";
    private selectedIndex = 0;
    private showAbilityDescription = false;
    private pendingAction: BattleAction = "attack";
    private pendingSpecial?: special;
    private pendingItem?: InventoryItem;
    private disposed = false;

    constructor(
        private canvas: HTMLCanvasElement,
        private container: HTMLElement,
        private readonly inventory: BattleInventory,
        private readonly onExit: () => void
    ) {
        this.engine = new Engine(canvas, true);
        this.engine.maxFPS = 60;
        this.scene = this.createScene();
        this.battleData = new rpgBattleData(undefined, undefined, inventory);
        this.createSprites();

        this.overlay = document.createElement("div");
        this.overlay.className = "rpg-battle-overlay";
        this.menuElement = document.createElement("section");
        this.menuElement.className = "rpg-battle-menu";
        this.statusElement = document.createElement("div");
        this.statusElement.className = "rpg-battle-status";
        this.promptElement = document.createElement("p");
        this.promptElement.className = "rpg-battle-prompt";
        this.descriptionElement = document.createElement("div");
        this.descriptionElement.className = "rpg-battle-description";
        this.descriptionElement.setAttribute("aria-live", "polite");
        this.optionsElement = document.createElement("div");
        this.optionsElement.className = "rpg-battle-options";
        this.logElement = document.createElement("div");
        this.logElement.className = "rpg-battle-log";
        this.logElement.setAttribute("aria-live", "polite");
        this.menuElement.append(
            this.statusElement,
            this.promptElement,
            this.descriptionElement,
            this.optionsElement,
            this.logElement
        );
        this.overlay.append(this.menuElement);
        this.container.append(this.overlay);

        this.styleElement = document.createElement("style");
        this.styleElement.textContent = `
            .rpg-battle-overlay {
                position: absolute; inset: 0; z-index: 5; display: flex; align-items: flex-end;
                pointer-events: none; color: #fff; font: 16px/1.35 Arial, sans-serif;
            }
            .rpg-battle-menu {
                pointer-events: auto; box-sizing: border-box; width: 100%; max-height: 48%;
                padding: 12px 18px 14px; background: rgba(8, 13, 27, .94);
                border-top: 2px solid #9ed5ff; display: grid; gap: 7px;
            }
            .rpg-battle-status { display: flex; justify-content: space-between; gap: 14px; flex-wrap: wrap; font-size: 13px; }
            .rpg-battle-status strong { color: #ffe28a; }
            .rpg-battle-prompt { margin: 0; color: #b7dfff; }
            .rpg-battle-description { color: #ffe28a; font-size: 14px; }
            .rpg-battle-options { display: flex; flex-wrap: wrap; gap: 8px; }
            .rpg-battle-options button {
                min-width: 130px; flex: 1 1 18%; padding: 10px 12px; border: 2px solid #76849c;
                border-radius: 4px; background: #1d2b45; color: #fff; font: inherit; cursor: pointer;
            }
            .rpg-battle-options button.selected, .rpg-battle-options button:focus {
                outline: none; border-color: #ffe28a; background: #344a6e;
            }
            .rpg-battle-options button:disabled { opacity: .6; cursor: default; }
            .rpg-battle-log { min-height: 54px; max-height: 100px; overflow-y: auto; font-size: 13px; color: #e0e5ef; }
            .rpg-battle-log p { margin: 2px 0; }
            @media (max-width: 650px) {
                .rpg-battle-menu { max-height: 56%; padding: 8px; }
                .rpg-battle-options button { min-width: 42%; }
                .rpg-battle-status { font-size: 11px; }
            }
        `;
        document.head.append(this.styleElement);

        this.keyHandler = event => this.handleKey(event);
        window.addEventListener("keydown", this.keyHandler);
        this.scene.actionManager = new ActionManager(this.scene);
        this.scene.actionManager.registerAction(new ExecuteCodeAction(ActionManager.OnKeyDownTrigger, event => {
            if (event.sourceEvent.key.toLowerCase() === "j") event.sourceEvent.preventDefault();
        }));
        this.renderUI();
        this.engine.runRenderLoop(() => this.scene.render());
        window.addEventListener("resize", this.resize);
    }

    private createScene(): Scene {
        const scene = new Scene(this.engine);
        scene.clearColor = new Color4(0.10, 0.15, 0.25, 1);
        const camera = new FreeCamera("BattleCamera", new Vector3(0, 0, -12), scene);
        camera.setTarget(Vector3.Zero());
        scene.activeCamera = camera;

        const light = new HemisphericLight("BattleLight", new Vector3(0, 1, -1), scene);
        light.intensity = 0.8;
        const background = MeshBuilder.CreatePlane("BattleBackdrop", { width: 16, height: 9 }, scene);
        background.position.z = 2;
        const backgroundMaterial = new StandardMaterial("BattleBackdropMaterial", scene);
        backgroundMaterial.diffuseColor = new Color3(0.13, 0.19, 0.31);
        backgroundMaterial.specularColor = Color3.Black();
        background.material = backgroundMaterial;

        const platform = MeshBuilder.CreateBox("BattlePlatform", { width: 15, height: 0.35, depth: 0.4 }, scene);
        platform.position.set(0, -2.35, 0.3);
        const platformMaterial = new StandardMaterial("BattlePlatformMaterial", scene);
        platformMaterial.diffuseColor = new Color3(0.22, 0.42, 0.34);
        platformMaterial.specularColor = Color3.Black();
        platform.material = platformMaterial;
        return scene;
    }

    private createSprites(): void {
        const addTeam = (team: statCharacters[], side: BattleSide): void => {
            team.forEach((character, index) => {
                const manager = new SpriteManager(
                    `${side}-${character.spriteName}-${index}`,
                    `./sprites/rpg/${character.spriteName}-battle-idle.png`,
                    1,
                    64,
                    this.scene,
                    0,
                    Texture.NEAREST_SAMPLINGMODE
                );
                const sprite = new Sprite(`${side}-${character.name}`, manager);
                const gap = team.length > 3 ? 1.05 : 1.8;
                const center = side === "actors" ? -2.8 : 2.8;
                const size = team.length > 3 ? 1 : 1.8;
                const x = center + (index - (team.length - 1) / 2) * gap;
                sprite.position = new Vector3(x, -0.75, 0);
                sprite.width = size;
                sprite.height = size * 4 / 3;
                sprite.invertU = side === "opponents";
                sprite.playAnimation(0, 9, true, 120);
                this.createEquipmentLabel(
                    character,
                    x,
                    sprite.position.y - sprite.height / 2 - 0.16,
                    team.length > 3 ? 1.15 : 1.7
                );
            });
        };
        addTeam(this.battleData.actors, "actors");
        addTeam(this.battleData.opponents, "opponents");
    }

    private createEquipmentLabel(character: statCharacters, x: number, y: number, width: number): void {
        const label = character.equipment?.name ?? "Rien";
        const texture = new DynamicTexture(
            `${character.name}-equipment-texture`,
            { width: 512, height: 72 },
            this.scene,
            false,
            Texture.NEAREST_SAMPLINGMODE
        );
        texture.hasAlpha = true;
        texture.drawText(label, null, 48, "bold 32px Arial", "#ffffff", null);

        const plane = MeshBuilder.CreatePlane(
            `${character.name}-equipment-label`,
            { width, height: 0.28 },
            this.scene
        );
        plane.position.set(x, y, -0.1);
        plane.isPickable = false;
        const material = new StandardMaterial(`${character.name}-equipment-label-material`, this.scene);
        material.diffuseTexture = texture;
        material.opacityTexture = texture;
        material.useAlphaFromDiffuseTexture = true;
        material.disableLighting = true;
        material.backFaceCulling = false;
        plane.material = material;
    }

    private handleKey(event: KeyboardEvent): void {
        if (this.disposed || event.repeat) return;
        if ((event.code === "Space" || event.key === " ") && this.mode === "specials") {
            event.preventDefault();
            this.showAbilityDescription = !this.showAbilityDescription;
            this.renderUI();
            return;
        }
        const key = event.key.toLowerCase();
        if (["arrowleft", "arrowright", "arrowup", "arrowdown", "enter", "escape"].includes(key)) {
            event.preventDefault();
        }
        if (key === "arrowleft" || key === "arrowup") {
            this.moveSelection(-1);
        } else if (key === "arrowright" || key === "arrowdown") {
            this.moveSelection(1);
        } else if (key === "enter") {
            this.activateSelection();
        } else if (key === "escape") {
            this.goBack();
        }
    }

    private moveSelection(direction: number): void {
        const options = this.getOptions();
        if (options.length === 0) return;
        this.selectedIndex = (this.selectedIndex + direction + options.length) % options.length;
        this.renderUI();
    }

    private activateSelection(): void {
        const option = this.getOptions()[this.selectedIndex];
        if (option) option.action();
    }

    private goBack(): void {
        this.showAbilityDescription = false;
        if (this.mode === "targets") {
            this.mode = this.pendingAction === "special"
                ? "specials"
                : this.pendingAction === "item" ? "items" : "main";
        } else if (this.mode === "specials" || this.mode === "items") this.mode = "main";
        else return;
        this.selectedIndex = 0;
        this.renderUI();
    }

    private getOptions(): MenuOption[] {
        const current = this.battleData.getCurrentTurn()?.character;
        if (this.battleData.winner) {
            return [{ label: "Recommencer", action: () => this.restartBattle() }];
        }
        if (!this.battleData.isPlayerTurn() || !current) return [];

        if (this.mode === "main") {
            return [
                { label: "Attaquer", action: () => this.selectAction("attack") },
                { label: "Capacités", action: () => this.openSpecials() },
                { label: "Défendre", action: () => this.doAction("defend") },
                {
                    label: `Objet (${this.inventory.getItems().reduce((total, item) => total + item.quantity, 0)})`,
                    action: () => this.openItems()
                },
                { label: "Fuir", action: () => this.doAction("escape") }
            ];
        }
        if (this.mode === "specials") {
            return [
                ...this.battleData.getAvailableSpecials(current).map(ability => ({
                    label: `${ability.name} — ${this.specialCostLabel(ability)}${ability.element ? ` · ${ability.element}` : ""}`,
                    action: () => this.selectSpecial(ability),
                    description: ability.description
                })),
                { label: "Retour", action: () => this.goBack() }
            ];
        }
        if (this.mode === "items") {
            const items = this.inventory.getItems();
            return [
                ...items.map(item => ({
                    label: `${item.name} ×${item.quantity} — ${item.description}`,
                    action: () => this.selectItem(item)
                })),
                ...(items.length === 0
                    ? [{ label: "Le sac est vide", action: () => this.goBack() }]
                    : []),
                { label: "Retour", action: () => this.goBack() }
            ];
        }

        const targets = this.battleData.getLivingTargets(
            this.pendingAction === "attack"
                || (this.pendingAction === "special"
                    && (this.pendingSpecial?.effect === "damage" || this.pendingSpecial?.effect === "steal"))
                ? "opponents"
                : "actors"
        );
        const pendingItem = this.pendingItem;
        const applicableTargets = pendingItem
            ? targets.filter(target => target.stats[pendingItem.stat] < target.maxStats[pendingItem.stat])
            : targets;
        const targetStat = pendingItem?.stat ?? "hp";
        const targetStatLabel = targetStat === "hp" ? "PV" : "PM";
        return [
            ...applicableTargets.map(target => ({
                label: `${target.name} · ${target.stats[targetStat]}/${target.maxStats[targetStat]} ${targetStatLabel}`,
                action: () => this.chooseTarget(target)
            })),
            ...(applicableTargets.length === 0
                ? [{
                    label: pendingItem
                        ? "Aucun allié ne peut profiter de cet objet"
                        : "Aucune cible disponible",
                    action: () => this.goBack()
                }]
                : []),
            { label: "Retour", action: () => this.goBack() }
        ];
    }

    private selectAction(action: BattleAction): void {
        this.pendingAction = action;
        this.pendingSpecial = undefined;
        this.pendingItem = undefined;
        this.showAbilityDescription = false;
        this.mode = "targets";
        this.selectedIndex = 0;
        this.renderUI();
    }

    private openSpecials(): void {
        this.mode = "specials";
        this.selectedIndex = 0;
        this.showAbilityDescription = false;
        this.renderUI();
    }

    private openItems(): void {
        this.mode = "items";
        this.selectedIndex = 0;
        this.renderUI();
    }

    private selectSpecial(ability: special): void {
        this.pendingAction = "special";
        this.pendingSpecial = ability;
        this.pendingItem = undefined;
        this.showAbilityDescription = false;
        this.mode = "targets";
        this.selectedIndex = 0;
        this.renderUI();
    }

    private selectItem(item: InventoryItem): void {
        this.pendingAction = "item";
        this.pendingSpecial = undefined;
        this.pendingItem = item;
        this.mode = "targets";
        this.selectedIndex = 0;
        this.renderUI();
    }

    private chooseTarget(target: statCharacters): void {
        this.battleData.performPlayerAction(
            this.pendingAction,
            target,
            this.pendingSpecial,
            this.pendingItem
        );
        this.mode = "main";
        this.selectedIndex = 0;
        this.renderUI();
    }

    private doAction(action: BattleAction): void {
        this.battleData.performPlayerAction(action);
        if (action === "escape") {
            this.onExit();
            return;
        }
        this.mode = "main";
        this.selectedIndex = 0;
        this.renderUI();
    }

    private restartBattle(): void {
        this.battleData = new rpgBattleData(undefined, undefined, this.inventory);
        this.mode = "main";
        this.selectedIndex = 0;
        this.renderUI();
    }

    private renderUI(): void {
        const current = this.battleData.getCurrentTurn();
        const options = this.getOptions();
        if (this.selectedIndex >= options.length) this.selectedIndex = 0;
        const teams = [
            `Équipe : ${this.battleData.actors.map(character => this.characterSummary(character)).join("  |  ")}`,
            `Adversaires : ${this.battleData.opponents.map(character => this.characterSummary(character)).join("  |  ")}`
        ];
        this.statusElement.replaceChildren();
        const weather = document.createElement("strong");
        weather.textContent = `Tour ${this.battleData.round} · Terrain : ${this.battleData.weather} · Prévision : ${this.battleData.forecast}`;
        this.statusElement.append(weather);
        for (const team of teams) {
            const line = document.createElement("span");
            line.textContent = team;
            this.statusElement.append(line);
        }

        if (this.battleData.winner) {
            this.promptElement.textContent = this.battleData.winner === "escape"
                ? "Fin du combat."
                : this.battleData.winner === "actors" ? "Victoire !" : "Défaite.";
        } else if (current?.side === "actors") {
            this.promptElement.textContent = this.mode === "specials"
                ? `${current.character.name} — choisissez une capacité (Espace : description).`
                : `${current.character.name} — ${this.battleData.phase} : choisissez une action.`;
        } else {
            this.promptElement.textContent = `${current?.character.name ?? "Combat"} — ${this.battleData.phase}…`;
        }

        const selectedOption = options[this.selectedIndex];
        const description = this.mode === "specials" && this.showAbilityDescription
            ? selectedOption?.description ?? ""
            : "";
        this.descriptionElement.textContent = description;
        this.descriptionElement.hidden = description.length === 0;

        this.logElement.replaceChildren();
        this.battleData.log.forEach(message => {
            const line = document.createElement("p");
            line.textContent = message;
            this.logElement.append(line);
        });
        this.logElement.scrollTop = this.logElement.scrollHeight;

        this.optionsElement.replaceChildren();
        options.forEach((option, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = option.label;
            button.classList.toggle("selected", index === this.selectedIndex);
            button.setAttribute("aria-pressed", index === this.selectedIndex ? "true" : "false");
            button.addEventListener("click", () => option.action());
            this.optionsElement.append(button);
        });
    }

    private characterSummary(character: statCharacters): string {
        const statuses = character.statuses.map(status => status.name).join(", ");
        return `${character.name} niv. ${character.level} ${character.stats.hp}/${character.maxStats.hp} PV · ${character.stats.mp}/${character.maxStats.mp} PM${statuses ? ` · ${statuses}` : ""}`;
    }

    private specialCostLabel(ability: special): string {
        if (this.battleData.weather === "Zenith" && ability.element === "braise") return "0 PM";
        if (this.battleData.weather === "Maelstrom") return `${ability.cost} PV`;
        return `${ability.cost} PM`;
    }

    private resize = (): void => this.engine.resize();

    public dispose(): void {
        this.disposed = true;
        window.removeEventListener("keydown", this.keyHandler);
        window.removeEventListener("resize", this.resize);
        this.engine.stopRenderLoop();
        this.overlay.remove();
        this.styleElement.remove();
        this.scene.dispose();
        this.engine.dispose();
    }
}
