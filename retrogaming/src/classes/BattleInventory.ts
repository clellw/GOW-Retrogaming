export type InventoryStat = "hp" | "mp";

export interface InventoryItem {
    id: string;
    name: string;
    description: string;
    stat: InventoryStat;
    amount: number;
    quantity: number;
}

export class BattleInventory {
    private readonly items: InventoryItem[] = [
        {
            id: "potion",
            name: "Potion",
            description: "Rend 15 PV",
            stat: "hp",
            amount: 15,
            quantity: 3
        },
        {
            id: "ether",
            name: "Éther",
            description: "Rend 10 PM",
            stat: "mp",
            amount: 10,
            quantity: 2
        }
    ];

    public getItems(): InventoryItem[] {
        return this.items.filter(item => item.quantity > 0).map(item => ({ ...item }));
    }

    public getItem(id: string): InventoryItem | undefined {
        const item = this.items.find(entry => entry.id === id && entry.quantity > 0);
        return item ? { ...item } : undefined;
    }

    public consume(id: string): boolean {
        const item = this.items.find(entry => entry.id === id && entry.quantity > 0);
        if (!item) return false;
        item.quantity--;
        return true;
    }
}
