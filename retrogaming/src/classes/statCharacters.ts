import { special } from "./special";
import { talent } from "./talent";

interface Dictionary<T> {
    [key: string]: T;
}



export class statCharacters {
    public name: string;
    public level!: number;
    public stats: Dictionary<number>;
    public talent: talent;
    public specials!: special[];

    constructor(name: string, talent: talent) {
        this.name = name;
        this.level = 1;
        this.stats = {
            "hp": 1,
            "mp": 1,
            "att": 1,
            "def": 1,
            "mag": 1,
            "res": 1,
            "spe": 1,
        };

        this.talent = talent;

    }
}