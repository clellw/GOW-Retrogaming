import { statCharacters } from "./statCharacters";
import charactersData from "./statCharacters.json";
import { Element, Forecast, special, SpecialEffect } from "./special";
import { TalentEffect, talent } from "./talent";
import { BattleInventory, InventoryItem } from "./BattleInventory";
import { Equipment, EquipmentEffect, EquipmentRecord } from "./Equipment";

export type { Forecast } from "./special";

export type BattleAction = "attack" | "special" | "defend" | "item" | "escape";
export type BattleSide = "actors" | "opponents";

export interface BattleCharacterRecord {
    name: string;
    level: number;
    stats: Record<string, number>;
    talent: { talentID: number; name: string; description: string; effect: TalentEffect };
    equipment?: EquipmentRecord;
    specials: {
        specID: number;
        name: string;
        description: string;
        cost: number;
        effect: SpecialEffect;
        power: number;
        learnedAtLevel: number;
        element?: Element;
        forecast?: Forecast;
    }[];
}

interface TurnEntry {
    character: statCharacters;
    side: BattleSide;
}

const records = charactersData as BattleCharacterRecord[];
const forecasts: Forecast[] = [
    "Plein air", "Zenith", "Dégagé", "Trombe", "Accalmie", "Brouillard",
    "Maelstrom", "Simoun", "Blizzard", "Averse avec éclaircies", "Surcharge"
];

export class rpgBattleData {
    public actors: statCharacters[];
    public opponents: statCharacters[];
    public inventory: BattleInventory;
    public state = "start";
    public phase = "Checkup Phase";
    public round = 0;
    public weather: Forecast = "Plein air";
    public forecast: Forecast = "Plein air";
    public log: string[] = [];
    public winner: BattleSide | "escape" | undefined;

    private turnOrder: TurnEntry[] = [];
    private turnIndex = 0;
    private forecastChanged = false;
    private roundLastActor?: statCharacters;
    private clearAirHolder?: statCharacters;

    constructor(
        playerRecords: BattleCharacterRecord[] = records,
        opponentRecords: BattleCharacterRecord[] = records,
        inventory: BattleInventory = new BattleInventory()
    ) {
        this.validateTeamSize(playerRecords.length, 1, 4, "joueur");
        this.validateTeamSize(opponentRecords.length, 1, 6, "ennemi");
        this.inventory = inventory;
        this.actors = playerRecords.map(record => this.createCharacter(record));
        this.opponents = opponentRecords.map(record => this.createCharacter(record, `Adversaire ${record.name}`));
        this.log.push(`Un combat commence ! ${this.actors.length} combattant(s) côté joueur, ${this.opponents.length} en face.`);
        this.beginRound();
        this.advanceTurns();
    }

    private validateTeamSize(size: number, minimum: number, maximum: number, team: string): void {
        if (size < minimum || size > maximum) {
            throw new RangeError(`L'équipe ${team} doit compter entre ${minimum} et ${maximum} combattants.`);
        }
    }

    private createCharacter(record: BattleCharacterRecord, name = record.name): statCharacters {
        const characterTalent = new talent(
            record.talent.talentID,
            record.talent.name,
            record.talent.description,
            record.talent.effect
        );
        const character = new statCharacters(
            name,
            characterTalent,
            record.name,
            record.equipment ? new Equipment(record.equipment) : undefined
        );
        const abilities = record.specials.map(item =>
            new special(
                item.specID,
                item.name,
                item.description,
                item.cost,
                item.effect,
                item.power,
                item.element,
                item.forecast,
                item.learnedAtLevel
            )
        );
        character.setAbilityCatalog(abilities);
        character.setBaseStats(record.stats, record.level);
        return character;
    }

    public getCurrentTurn(): TurnEntry | undefined {
        return this.turnOrder[this.turnIndex];
    }

    public isPlayerTurn(): boolean {
        return this.getCurrentTurn()?.side === "actors" && !this.winner;
    }

    public getLivingTargets(side: BattleSide): statCharacters[] {
        return this.getTeam(side).filter(character => character.stats.hp > 0);
    }

    public getAvailableSpecials(character: statCharacters): special[] {
        return character.specials.filter(item => item.unlocked && this.canPayCost(character, item));
    }

    public getForecasts(): Forecast[] {
        return forecasts;
    }

    public performPlayerAction(
        action: BattleAction,
        target?: statCharacters,
        selectedSpecial?: special,
        selectedItem?: InventoryItem
    ): void {
        const current = this.getCurrentTurn();
        if (!current || current.side !== "actors" || this.winner) return;
        this.phase = "Action Phase";

        if (action === "escape") {
            this.winner = "escape";
            this.state = "finished";
            this.log.push(`${current.character.name} prend la fuite. Le combat est terminé.`);
            return;
        }

        if (action === "defend") {
            current.character.guarding = true;
            this.log.push(`${current.character.name} se met en garde.`);
        } else if (action === "attack" && target) {
            this.attack(current.character, target, false);
        } else if (action === "special" && target && selectedSpecial) {
            this.useSpecial(current.character, target, selectedSpecial, false);
        } else if (action === "item" && target && selectedItem) {
            if (!this.useInventoryItem(target, selectedItem)) {
                this.phase = "Choice Phase";
                return;
            }
        } else {
            return;
        }

        this.finishCurrentTurn(current.character);
        this.advanceTurns();
    }

    private beginRound(): void {
        if (this.winner) return;
        this.state = "battle";
        this.round++;
        this.phase = "Checkup Phase";
        this.forecastChanged = false;
        this.roundLastActor = undefined;
        this.weather = this.forecast;
        this.log.push(`--- Tour ${this.round} : prévision « ${this.weather} ». ---`);
        this.applyWeatherAtCheckup();
        this.turnOrder = [
            ...this.actors.map(character => ({ character, side: "actors" as const })),
            ...this.opponents.map(character => ({ character, side: "opponents" as const }))
        ].filter(entry => entry.character.stats.hp > 0)
            .sort((a, b) => this.speedOf(b.character) - this.speedOf(a.character));
        if (this.weather === "Averse avec éclaircies") this.turnOrder.reverse();
        this.turnIndex = 0;
    }

    private advanceTurns(): void {
        while (!this.winner) {
            if (this.checkBattleEnd()) return;
            if (this.turnIndex >= this.turnOrder.length) {
                if (this.weather === "Dégagé" && this.roundLastActor) {
                    this.clearAirHolder = this.roundLastActor;
                    this.log.push(`Dégagé : ${this.clearAirHolder.name} reçoit la faveur du ciel.`);
                }
                this.beginRound();
                continue;
            }

            const current = this.turnOrder[this.turnIndex];
            if (current.character.stats.hp <= 0) {
                this.turnIndex++;
                continue;
            }
            current.character.guarding = false;
            if (current.character.statuses.some(status => status.name === "étourdi")) {
                this.log.push(`${current.character.name} est étourdi et perd son tour.`);
                this.finishCurrentTurn(current.character);
                continue;
            }
            this.phase = "Choice Phase";
            if (current.side === "actors") return;

            this.phase = "Action Phase";
            const enemy = current.character;
            const available = this.getAvailableSpecials(enemy);
            const ability = available[Math.floor(Math.random() * available.length)];
            if (ability && Math.random() < 0.35) {
                const targetSide: BattleSide = ability.effect === "damage" || ability.effect === "steal"
                    ? "actors"
                    : "opponents";
                const target = this.getLivingTargets(targetSide)
                    .sort((a, b) => a.stats.hp - b.stats.hp)[0];
                if (target) this.useSpecial(enemy, target, ability, true);
            } else {
                const target = this.getLivingTargets("actors")
                    .sort((a, b) => a.stats.hp - b.stats.hp)[0];
                if (target) this.attack(enemy, target, false);
            }
            this.finishCurrentTurn(enemy);
        }
    }

    private finishCurrentTurn(character: statCharacters): void {
        this.phase = "Ending Phase";
        this.roundLastActor = character;
        this.applyEndingEffects(character);
        this.turnIndex++;
        this.phase = "Printing phase";
    }

    private applyEndingEffects(character: statCharacters): void {
        for (let index = character.statuses.length - 1; index >= 0; index--) {
            const status = character.statuses[index];
            if (status.name === "brûlé") {
                this.damage(character, Math.max(1, status.power), `${character.name} subit ${Math.max(1, status.power)} dégâts de brûlure.`);
            } else if (status.name === "régénération") {
                const healed = this.restore(character, "hp", status.power);
                this.log.push(`${character.name} récupère ${healed} PV grâce à la régénération.`);
            } else if (status.name === "silence") {
                const drained = Math.min(character.stats.mp, status.power);
                character.stats.mp -= drained;
                if (drained > 0) this.log.push(`${character.name} perd ${drained} PM à cause de l'effet lunaire.`);
            }
            status.turns--;
            if (status.turns <= 0) character.statuses.splice(index, 1);
        }

        if (this.weather === "Dégagé" && this.clearAirHolder === character && character.stats.hp > 0) {
            const hp = this.restore(character, "hp", 2);
            const mp = this.restore(character, "mp", 2);
            this.log.push(`Dégagé rend ${hp} PV et ${mp} PM à ${character.name}.`);
        }

        if (character.equipment?.effect === "end-turn-heal" && character.stats.hp > 0) {
            const healed = this.restore(character, "hp", character.equipment.value);
            if (healed > 0) {
                this.log.push(`Équipement ${character.equipment.name} : ${character.name} récupère ${healed} PV.`);
            }
        }
    }

    private applyWeatherAtCheckup(): void {
        if (this.weather === "Trombe") {
            for (const character of [...this.actors, ...this.opponents]) {
                if (character.stats.hp > 0) {
                    character.statuses = [];
                    this.applyStatus(character, "trempé", 2, 1);
                }
            }
            this.log.push("Trombe : l'effet source remplace les effets précédents de chacun.");
        } else if (this.weather === "Zenith") {
            this.log.push("Zenith : les capacités braise ne coûtent aucun PM.");
        } else if (this.weather === "Maelstrom") {
            this.log.push("Maelstrom : les capacités coûtent des PV au lieu des PM.");
        } else if (this.weather === "Surcharge") {
            this.log.push("Surcharge : une attaque létale laisse 1 PV si la cible en avait plus.");
        } else if (this.weather === "Accalmie") {
            this.log.push("Accalmie : les nouveaux boosts et malus sont doublés.");
        } else if (this.weather === "Brouillard" || this.weather === "Simoun" || this.weather === "Blizzard") {
            this.log.push(`${this.weather} : aucun effet de combat défini pour le moment.`);
        }
    }

    private attack(attacker: statCharacters, target: statCharacters, magical: boolean): void {
        const weakened = attacker.statuses.find(status => status.name === "affaibli");
        const boosted = attacker.statuses.find(status => status.name === "renforcé");
        let power = magical ? attacker.stats.mag : attacker.stats.att;
        if (attacker.talent.effect === "low-health-attack" && attacker.stats.hp <= attacker.maxStats.hp / 2) {
            power = Math.ceil(power * 1.5);
            this.log.push(`Talent ${attacker.talent.name} de ${attacker.name} : puissance accrue !`);
        }
        power = this.applyEquipmentAttackBonus(attacker, power, magical);
        if (weakened) power = Math.floor(power * (1 - Math.min(0.75, weakened.power * 0.1)));
        if (boosted) power = Math.ceil(power * (1 + boosted.power * 0.1));
        const defense = magical ? target.stats.res : target.stats.def;
        const wetPenalty = target.statuses.some(status => status.name === "trempé") ? 1 : 0;
        const amount = Math.max(1, power - defense - wetPenalty);
        this.damage(target, amount, `${attacker.name} inflige ${amount} dégâts à ${target.name}${magical ? " (magiques)" : ""}.`, true);
        if (magical && target.talent.effect === "magic-mp" && target.stats.hp > 0) {
                const gained = this.restore(target, "mp", amount);
                this.log.push(`Talent ${target.talent.name} : ${target.name} récupère ${gained} PM.`);
        }
    }

    private useSpecial(user: statCharacters, target: statCharacters, ability: special, isEnemy: boolean): void {
        const cost = this.costOf(ability);
        if (!this.canPayCost(user, ability)) {
            this.log.push(`${user.name} n'a pas assez de ressources pour ${ability.name}.`);
            return;
        }
        if (this.weather === "Maelstrom") user.stats.hp -= cost;
        else user.stats.mp -= cost;
        this.log.push(`${user.name} utilise ${ability.name}${ability.element ? ` (${ability.element})` : ""} sur ${target.name}${cost ? ` : coût ${cost} ${this.weather === "Maelstrom" ? "PV" : "PM"}` : ""}.`);

        if (ability.effect === "heal") {
            const healed = this.restore(target, "hp", ability.power + user.stats.mag);
            this.log.push(`${target.name} récupère ${healed} PV.`);
            if (ability.element === "lueur") this.applyStatus(target, "régénération", 2, Math.ceil(ability.power / 2));
        } else if (ability.effect === "boost") {
            this.applyStatus(target, "renforcé", 2, ability.power);
            this.log.push(`${target.name} est renforcé.`);
        } else {
            const magical = ability.element !== undefined;
            const defense = magical ? target.stats.res : target.stats.def;
            const power = this.applyEquipmentAttackBonus(
                user,
                ability.power + (magical ? user.stats.mag : user.stats.att),
                magical
            );
            const amount = Math.max(1, power - defense);
            this.damage(target, amount, `${user.name} inflige ${amount} dégâts à ${target.name} avec ${ability.name}.`, true);
            if (ability.element) this.applyElement(ability.element, target);
            if (ability.effect === "steal" && ability.element === "lueur" && this.clearAirHolder === target) {
                this.clearAirHolder = user;
                this.log.push(`L'effet de Dégagé est subtilisé par ${user.name}.`);
            }
        }

        if (ability.forecast) this.changeForecast(ability.forecast, user);
        if (isEnemy && ability.effect === "heal" && target === user) {
            this.log.push(`${user.name} se soigne.`);
        }
    }

    private applyEquipmentAttackBonus(attacker: statCharacters, power: number, magical: boolean): number {
        const expectedEffect: EquipmentEffect = magical
            ? "magical-attack-boost"
            : "physical-attack-boost";
        const equipment = attacker.equipment;
        if (!equipment || equipment.effect !== expectedEffect) return power;

        const increasedPower = Math.ceil(power * (1 + equipment.value / 100));
        this.log.push(`Équipement ${equipment.name} : puissance d'attaque de ${attacker.name} augmentée de ${equipment.value} %.`);
        return increasedPower;
    }

    private useInventoryItem(target: statCharacters, selectedItem: InventoryItem): boolean {
        const item = this.inventory.getItem(selectedItem.id);
        if (!item) {
            this.log.push(`${selectedItem.name} n'est plus disponible dans le sac.`);
            return false;
        }
        if (!this.actors.includes(target) || target.stats.hp <= 0) {
            this.log.push(`${target.name} ne peut pas recevoir cet objet.`);
            return false;
        }
        const restored = this.restore(target, item.stat, item.amount);
        if (restored === 0) {
            this.log.push(`${target.name} n'a pas besoin de ${item.name}.`);
            return false;
        }
        if (!this.inventory.consume(item.id)) {
            this.log.push(`${item.name} n'est plus disponible dans le sac.`);
            return false;
        }
        this.log.push(`${this.getCurrentTurn()?.character.name} utilise ${item.name} sur ${target.name} : ${restored} ${item.stat === "hp" ? "PV" : "PM"} récupérés. Il en reste ${item.quantity - 1}.`);
        return true;
    }

    private applyElement(element: Element, target: statCharacters): void {
        const effectByElement: Record<Element, { status: string; power: number }> = {
            braise: { status: "brûlé", power: 2 },
            source: { status: "trempé", power: 1 },
            "zèle": { status: "renforcé", power: 2 },
            cime: { status: "protégé", power: 2 },
            "étincelle": { status: "étourdi", power: 1 },
            lueur: { status: "régénération", power: 2 },
            croissant: { status: "silence", power: 2 },
            astre: { status: "affaibli", power: 2 }
        };
        const effect = effectByElement[element];
        this.applyStatus(target, effect.status, 2, effect.power);
        this.log.push(`Effet ${element} : ${target.name} est ${effect.status}.`);
    }

    private applyStatus(target: statCharacters, name: string, turns: number, power: number): void {
        const statusPower = this.weather === "Accalmie" && (name === "renforcé" || name === "affaibli")
            ? power * 2
            : power;
        target.statuses = target.statuses.filter(status => status.name !== name);
        target.statuses.push({ name, turns, power: statusPower });
    }

    private changeForecast(next: Forecast, user: statCharacters): void {
        if (this.forecastChanged) {
            this.log.push(`La prévision ne change pas : le premier changement du tour a déjà été pris en compte.`);
            return;
        }
        this.forecast = next;
        this.forecastChanged = true;
        this.log.push(`${user.name} change la prévision : ${next} sera actif au prochain tour.`);
    }

    private damage(target: statCharacters, amount: number, message: string, isAttack = false): void {
        const protection = target.statuses.find(status => status.name === "protégé");
        const reduced = Math.max(1, amount - (protection ? protection.power : 0));
        const damage = target.guarding ? Math.max(1, Math.ceil(reduced / 3)) : reduced;
        const hp = target.stats.hp;
        const nextHp = isAttack && this.weather === "Surcharge" && hp > 1 && damage >= hp
            ? 1
            : Math.max(0, hp - damage);
        target.stats.hp = nextHp;
        this.log.push(target.guarding ? `${message} La garde divise les dégâts reçus par trois.` : message);
        if (hp > 0 && nextHp === 0) this.log.push(`${target.name} est K.O. !`);
    }

    private restore(target: statCharacters, stat: "hp" | "mp", amount: number): number {
        const before = target.stats[stat];
        target.stats[stat] = Math.min(target.maxStats[stat], before + Math.max(0, amount));
        return target.stats[stat] - before;
    }

    private canPayCost(user: statCharacters, ability: special): boolean {
        const cost = this.costOf(ability);
        if (this.weather === "Maelstrom") return user.stats.hp > cost;
        if (this.weather === "Zenith" && ability.element === "braise") return true;
        return user.stats.mp >= cost;
    }

    private costOf(ability: special): number {
        return this.weather === "Zenith" && ability.element === "braise" ? 0 : ability.cost;
    }

    private speedOf(character: statCharacters): number {
        const haste = character.statuses.some(status => status.name === "renforcé") ? 2 : 0;
        return character.stats.spe + haste;
    }

    private getTeam(side: BattleSide): statCharacters[] {
        return side === "actors" ? this.actors : this.opponents;
    }

    private checkBattleEnd(): boolean {
        if (this.getLivingTargets("actors").length === 0) {
            this.winner = "opponents";
        } else if (this.getLivingTargets("opponents").length === 0) {
            this.winner = "actors";
        }
        if (this.winner) {
            this.state = "finished";
            this.phase = "Ending Phase";
            this.log.push(this.winner === "actors" ? "Victoire de l'équipe du joueur !" : "L'équipe du joueur a été vaincue.");
            return true;
        }
        return false;
    }
}
