import React, { useState } from 'react';
import { Coins, MapPin, ShoppingBag, Check } from 'lucide-react';
import { SHOP_ITEMS } from '../data/catalog';
import { ShopItem } from '../types';

interface ShopViewProps {
  gold: number;
  inventory: Record<string, number>;
  onBuyItem: (item: ShopItem) => void;
  onStartPlacingItem: (item: ShopItem) => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  gold,
  inventory,
  onBuyItem,
  onStartPlacingItem,
}) => {
  const [recentMsg, setRecentMsg] = useState<string | null>(null);

  const handleBuy = (item: ShopItem) => {
    if (gold < item.price) return;
    onBuyItem(item);
    setRecentMsg(`“${item.name}” alındı! İndi “Şəhərdə yerləşdir” düyməsi ilə boş sahəyə qoy.`);
  };

  return (
    <div className="h-full overflow-y-auto custom-scroll bg-slate-50 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-sky-700">Yalnız virtual oyun qızılı ilə</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Tikinti mağazası
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5">
            <Coins className="w-5 h-5 text-amber-500" />
            <span className="text-xs font-semibold text-amber-800">Balansın:</span>
            <span className="font-math text-lg font-extrabold text-amber-950">{gold} qızıl</span>
          </div>
        </div>

        {recentMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-900">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{recentMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SHOP_ITEMS.map((item) => {
            const owned = inventory[item.id] || 0;
            const canAfford = gold >= item.price;

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:shadow-sm transition-shadow"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold" style={{ color: item.accentColor }}>
                      {item.geometryTag}
                    </span>
                    <span className="font-math font-bold text-slate-700">
                      Anbarda: {owned}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">{item.name}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="inline-flex items-center gap-1 font-math text-sm font-extrabold text-amber-700">
                    <Coins className="w-4 h-4 text-amber-500" />
                    {item.price}
                  </div>

                  <div className="flex items-center gap-2">
                    {owned > 0 && (
                      <button
                        type="button"
                        onClick={() => onStartPlacingItem(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap transition-colors"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Şəhərdə yerləşdir
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleBuy(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-bold whitespace-nowrap transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Al
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
