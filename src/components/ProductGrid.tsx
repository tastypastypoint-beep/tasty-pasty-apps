import React, { useState } from "react";
import { Product } from "../types/pos";
import { sanitizeImageUrl } from "../utils/posHelpers";

interface ProductGridProps {
  products: Product[];
  cart: Record<number, number>;
  onAddToCart: (productId: number) => void;
}

const ProductThumb: React.FC<{ imageUrl: string; name: string }> = ({
  imageUrl,
  name
}) => {
  const [failed, setFailed] = useState(false);
  const validImg = sanitizeImageUrl(imageUrl);

  return (
    <div className="mb-2.5 flex h-[118px] w-full items-center justify-center overflow-hidden rounded-xl border border-[#d81b60]/15 bg-gradient-to-br from-[#fce7f3] to-[#fef3c7]">
      {validImg && !failed ? (
        <img
          src={validImg}
          alt={name}
          onError={() => setFailed(true)}
          className="block h-full w-full object-cover"
        />
      ) : null}
    </div>
  );
};

export const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  cart,
  onAddToCart
}) => {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {products.map((p) => {
        const qtyInCart = cart[p.id] || 0;
        const isLowStock = p.stock <= 10;

        return (
          <div
            key={p.id}
            role="button"
            tabIndex={0}
            onClick={() => onAddToCart(p.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onAddToCart(p.id);
              }
            }}
            className="product-card-theme flex cursor-pointer flex-col justify-between rounded-2xl p-3 transition duration-150 select-none"
          >
            <div>
              <ProductThumb imageUrl={p.image} name={p.name} />
              <div className="mb-1 text-[0.98rem] font-bold text-[#1f2937]">
                {p.name}
                {qtyInCart > 0 ? ` (${qtyInCart}টি)` : ""}
              </div>
              <div
                className={`mb-2 inline-block w-fit rounded-full px-2 py-0.5 text-[0.82rem] font-bold ${
                  isLowStock
                    ? "bg-[#fee2e2]/85 text-[#dc2626]"
                    : "bg-white/75 text-[#059669]"
                }`}
              >
                স্টক: {p.stock} পিস
              </div>
            </div>
            <div className="self-end rounded-full border border-[#d81b60]/20 bg-white/80 px-2.5 py-0.5 text-right text-base font-bold text-[#ad1457]">
              ৳ {p.price}
            </div>
          </div>
        );
      })}
    </div>
  );
};
