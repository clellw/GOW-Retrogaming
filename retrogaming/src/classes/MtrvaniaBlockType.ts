import { MtrvaniaBlock } from "./MtrvaniaBlock";

export class MtrvaniaBlockType {

    public static allTypes: { [key: string]: MtrvaniaBlock } = {
        "soil": new MtrvaniaBlock(false, 1, 1, 1, 0),
        "ashy": new MtrvaniaBlock(false, 1, 1, 1, 1)
    }
    
}