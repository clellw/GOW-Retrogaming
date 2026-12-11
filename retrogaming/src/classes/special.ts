export class special {
    public specID: number;
    public name: string;
    public description: string;
    public cost!: number;
    public typing!: string;
    public target!: string;
    public unlocked!: boolean;

    constructor(specID: number, name: string, description: string) {
        this.specID = specID;
        this.name = name;
        this.description = description;

        

    }

}