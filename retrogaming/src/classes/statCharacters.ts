import { special } from "./special";
import { talent } from "./talent";
import { Equipment } from "./Equipment";

interface Dictionary<T> {
    [key: string]: T;
}

export class statCharacters {
    public name: string;
    public level = 1;
    public baseStats: Dictionary<number>;
    public stats: Dictionary<number>;
    public maxStats: Dictionary<number>;
    public talent: talent;
    public specials: special[] = [];
    public statuses: { name: string; turns: number; power: number }[] = [];
    public guarding = false;
    public spriteName: string;
    public readonly equipment?: Equipment;
    private abilityCatalog: special[] = [];

    constructor(name: string, talent: talent, spriteName = name, equipment?: Equipment) {
        this.name = name;
        this.spriteName = spriteName;
        this.equipment = equipment;
        this.baseStats = {
            "hp": 1,
            "mp": 1,
            "att": 1,
            "def": 1,
            "mag": 1,
            "res": 1,
            "spe": 1,
        };
        this.stats = { ...this.baseStats };
        this.maxStats = { ...this.stats };

        this.talent = talent;
    }

    public setBaseStats(baseStats: Dictionary<number>, level: number): void {
        this.baseStats = { ...baseStats };
        this.stats = { ...this.baseStats };
        this.maxStats = { ...this.stats };
        this.level = 1;
        this.validateLevel(level);
        this.learnAbilitiesThroughLevel(this.level);
        while (this.level < level) this.levelUp();
    }

    public setAbilityCatalog(abilities: special[]): void {
        this.abilityCatalog = [...abilities];
        this.learnAbilitiesThroughLevel(this.level);
    }

    public levelUp(): special[] {
        if (this.level >= 25) {
            throw new RangeError("Un personnage ne peut pas dépasser le niveau 25.");
        }

        this.level++;
        for (const statName of Object.keys(this.maxStats)) {
            const previousMax = this.maxStats[statName];
            const nextMax = Math.ceil(previousMax * 1.04);
            this.maxStats[statName] = nextMax;
            if (statName === "hp" || statName === "mp") {
                const current = this.stats[statName];
                this.stats[statName] = current === 0
                    ? 0
                    : Math.min(nextMax, current + nextMax - previousMax);
            } else {
                this.stats[statName] = nextMax;
            }
        }

        return this.learnAbilitiesThroughLevel(this.level);
    }

    public learnSpecial(ability: special): boolean {
        if (this.specials.some(known => known.specID === ability.specID)) return false;
        ability.unlocked = true;
        this.specials.push(ability);
        return true;
    }

    private learnAbilitiesThroughLevel(level: number): special[] {
        const learned: special[] = [];
        for (const ability of this.abilityCatalog) {
            if (ability.learnedAtLevel <= level && this.learnSpecial(ability)) {
                learned.push(ability);
            }
        }
        return learned;
    }

    private validateLevel(level: number): void {
        if (!Number.isInteger(level) || level < 1 || level > 25) {
            throw new RangeError("Le niveau d'un personnage doit être compris entre 1 et 25.");
        }
    }
}