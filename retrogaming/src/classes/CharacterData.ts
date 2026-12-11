import { special } from "./special";
import { talent } from "./talent";

export interface CharacterData {
    name: string;
    level: number;
    stats: {
        [key: string]: number;
    };
    talent: talent;
    specials: special[];
}