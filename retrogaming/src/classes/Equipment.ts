export type EquipmentEffect =
    | "end-turn-heal"
    | "physical-attack-boost"
    | "magical-attack-boost";

export interface EquipmentRecord {
    id: string;
    name: string;
    description: string;
    effect: EquipmentEffect;
    value: number;
}

export class Equipment {
    public readonly id: string;
    public readonly name: string;
    public readonly description: string;
    public readonly effect: EquipmentEffect;
    public readonly value: number;

    constructor(record: EquipmentRecord) {
        this.id = record.id;
        this.name = record.name;
        this.description = record.description;
        this.effect = record.effect;
        this.value = record.value;
    }
}
