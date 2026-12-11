import { Observable } from "@babylonjs/core";
import { statCharacters } from "./statCharacters";

export interface GameData {
    crew: statCharacters[];
    flags: Record<string, boolean>;
}

export class GameState {
    private data: GameData = {
        crew: [],
        flags: {},
    };

    // Un observable par type de changement (ou un seul générique, voir plus bas)
    readonly onChanged = new Observable<{ key: keyof GameData; value: unknown }>();

    get<K extends keyof GameData>(key: K): GameData[K] {
        return this.data[key];
    }

    set<K extends keyof GameData>(key: K, value: GameData[K]): void {
        if (this.data[key] === value) return; // pas de notification inutile
        this.data[key] = value;
        this.onChanged.notifyObservers({ key, value });
    }

    setFlag(name: string, value = true): void {
        this.data.flags[name] = value;
        this.onChanged.notifyObservers({ key: "flags", value: this.data.flags });
    }
    /*
    snapshot(): GameData {
        return structuredClone(this.data);
    }*/

    load(saved: GameData): void {
        this.data = saved;
        this.onChanged.notifyObservers({ key: "flags", value: saved.flags }); // ou notifier chaque clé
    }
}