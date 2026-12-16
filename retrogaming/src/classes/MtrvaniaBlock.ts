export class MtrvaniaBlock {
    private collison: boolean;
    private cushion: number;
    private adherence: number;
    private friction: number;
    public sprite: number;

    constructor(collison: boolean, cushion: number, adherence: number, friction: number, sprite: number) {
        this.collison = collison;
        this.cushion = cushion;
        this.adherence = adherence;
        this.friction = friction;
        this.sprite = sprite;
    }

    public canCollide(): boolean { return this.collison; }
}