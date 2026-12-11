import { statCharacters } from "./statCharacters";
import charactersData from "./statCharacters.json";

import { talent } from "./talent";
import { special } from "./special";




export class rpgBattleData {
    public actors: statCharacters[];
    public opponents!: statCharacters[];
    public state: string;

    constructor() {
        this.state = "start";

        this.actors = charactersData.map(data => {

        const characterTalent = new talent(
            data.talent.talentID,
            data.talent.name,
            data.talent.description
        );

        const character = new statCharacters(
            data.name,
            characterTalent
        );

        character.level = data.level;
        character.stats = data.stats;

        character.specials = data.specials.map(s =>
            new special(
                s.specID,
                s.name,
                s.description,
            )
        );

        return character;
    });

    console.log(this.actors);
    }

}