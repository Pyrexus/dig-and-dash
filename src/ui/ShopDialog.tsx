import { Check, Coins, Drill, Flashlight, Heart, Magnet, Shovel, Wind } from 'lucide-react';
import { SHOP_ITEMS } from '../data';
import { soundEngine } from '../audio/soundEngine';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';
import { NativeDialog } from './NativeDialog';

const ICON_MAP: Record<string, React.ReactNode> = {
  shovel: <Shovel size={20} />,
  drill: <Drill size={20} />,
  lamp: <Flashlight size={20} />,
  oxygen: <Wind size={20} />,
  heart: <Heart size={20} />,
  magnet: <Magnet size={20} />,
};

export function ShopDialog() {
  const open = useGameStore((s) => s.shopOpen);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const coins = useGameStore((s) => s.coins);
  const ownedItems = useGameStore((s) => s.ownedItems);

  return (
    <NativeDialog
      open={open}
      onClose={() => setShopOpen(false)}
      titleId="shop-dialog-title"
      className="shop-dialog"
    >
      <div className="dialog-header">
        <div>
          <span className="dialog-kicker">SUBTERRANEAN OUTFITTER</span>
          <h1 id="shop-dialog-title">Cavern Gear &amp; Supplies</h1>
        </div>
        <div className="dialog-header-right">
          <div className="coin-pill">
            <Coins size={15} className="coin-icon" /> {coins.toLocaleString()}
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              soundEngine.playUiClick();
              setShopOpen(false);
            }}
          >
            Close
          </button>
        </div>
      </div>

      <div className="shop-grid">
        {SHOP_ITEMS.map((item) => {
          const owned = !item.repeatable && ownedItems.includes(item.id);
          const canAfford = coins >= item.price;
          return (
            <div key={item.id} className={`shop-card ${owned ? 'is-owned' : ''}`}>
              <div className="shop-card-head">
                <span className="shop-icon">{ICON_MAP[item.icon] ?? <Coins size={20} />}</span>
                <span className="shop-cat">{item.category}</span>
              </div>
              <h2>{item.name}</h2>
              <p>{item.description}</p>
              <button
                type="button"
                className={owned ? 'btn-owned' : 'btn-primary'}
                disabled={owned || !canAfford}
                onClick={() => {
                  soundEngine.unlock();
                  gameBus.emit('game:shop-buy', { itemId: item.id });
                }}
              >
                {owned ? (
                  <>
                    <Check size={15} /> Equipped
                  </>
                ) : (
                  <>
                    <Coins size={14} /> Buy · {item.price.toLocaleString()}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </NativeDialog>
  );
}
