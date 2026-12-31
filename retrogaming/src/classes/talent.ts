export type TalentEffect = "magic-mp" | "low-health-attack";

export class talent {
    public talentID: number;
    public name: string;
    public description: string;
    public effect: TalentEffect;

    constructor(talentID: number, name: string, description: string, effect: TalentEffect = "magic-mp") {
        this.talentID = talentID;
        this.name = name;
        this.description = description;
        this.effect = effect;
    }
}