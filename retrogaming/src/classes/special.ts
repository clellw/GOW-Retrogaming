export type SpecialEffect = "damage" | "heal" | "boost" | "steal";
export type Element = "braise" | "source" | "zèle" | "cime" | "étincelle" | "lueur" | "croissant" | "astre";
export type Forecast =
    | "Plein air"
    | "Zenith"
    | "Dégagé"
    | "Trombe"
    | "Accalmie"
    | "Brouillard"
    | "Maelstrom"
    | "Simoun"
    | "Blizzard"
    | "Averse avec éclaircies"
    | "Surcharge";

export class special {
    public specID: number;
    public name: string;
    public description: string;
    public cost: number;
    public element?: Element;
    public effect: SpecialEffect;
    public power: number;
    public forecast?: Forecast;
    public learnedAtLevel: number;
    public unlocked: boolean;

    constructor(
        specID: number,
        name: string,
        description: string,
        cost = 0,
        effect: SpecialEffect = "damage",
        power = 1,
        element?: Element,
        forecast?: Forecast,
        learnedAtLevel = 1
    ) {
        this.specID = specID;
        this.name = name;
        this.description = description;
        this.cost = cost;
        this.effect = effect;
        this.power = power;
        this.element = element;
        this.forecast = forecast;
        this.learnedAtLevel = learnedAtLevel;
        this.unlocked = true;
    }
}