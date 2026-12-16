import React from 'react';
import { Product, ProductCategory } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface ProductGridProps {
  products: Product[];
  selectedCategory: ProductCategory;
  onSelectCategory: (cat: ProductCategory) => void;
  onSelectProduct: (product: Product) => void;
  gridRef: React.RefObject<HTMLElement | null>;
}

export const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  selectedCategory,
  onSelectCategory,
  onSelectProduct,
  gridRef,
}) => {
  const filteredProducts =
    selectedCategory === '전체상품'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  return (
    <section
      ref={gridRef}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 lg:py-16"
    >
      {/* 섹션 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 sm:pb-6 border-b border-zinc-200">
        <div>
          <p className="text-[11px] sm:text-xs font-medium text-amber-700">
            MANGO WHOLESALE &amp; RETAIL
          </p>
          <h2 className="mt-0.5 sm:mt-1 text-xl sm:text-2xl font-bold tracking-tight text-zinc-950">
            {selectedCategory}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-zinc-500 tabular-nums">
          총 <strong className="text-zinc-950 font-semibold">{filteredProducts.length}</strong>개 상품 · 도·소매 전문 가격 표기
        </p>
      </div>

      {/* 빈 상태 */}
      {filteredProducts.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm sm:text-base font-medium text-zinc-700">
            선택하신 카테고리에 등록된 상품이 없습니다.
          </p>
          <button
            type="button"
            onClick={() => onSelectCategory('전체상품')}
            className="mt-4 px-5 py-2.5 rounded-lg bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            전체상품 보기
          </button>
        </div>
      ) : (
        <div className="mt-5 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
          {filteredProducts.map((product) => {
            const discountRate =
              product.originalPrice > product.price
                ? Math.round(
                    ((product.originalPrice - product.price) /
                      product.originalPrice) *
                      100
                  )
                : 0;

            return (
              <article
                key={product.id}
                onClick={() => onSelectProduct(product)}
                className="group cursor-pointer flex flex-col"
              >
                {/* 4:3 상품 이미지 */}
                <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200/80 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md">
                  <ProductVisual
                    imageUrl={product.imageUrl}
                    imageSettings={product.imageSettings}
                    alt={product.name}
                    variant={product.illustrationVariant}
                    category={product.category}
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                {/* 카드 메타 & 가격 */}
                <div className="mt-2.5 sm:mt-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-zinc-500">
                      <span className="font-medium text-zinc-700">{product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-700 font-medium">도·소매</span>
                    </div>

                    <h3 className="mt-1 sm:mt-1.5 text-xs sm:text-base font-semibold text-zinc-950 leading-snug group-hover:text-amber-700 transition-colors line-clamp-2">
                      {product.name}
                    </h3>
                  </div>

                  <div className="mt-2.5 sm:mt-3 flex items-baseline gap-2 tabular-nums">
                    {discountRate > 0 && (
                      <span className="text-xs sm:text-sm font-bold text-amber-600">
                        {discountRate}%
                      </span>
                    )}
                    <span className="text-xs sm:text-base font-bold text-zinc-950">
                      {product.price.toLocaleString('ko-KR')}원
                    </span>
                    {product.originalPrice > product.price && (
                      <span className="text-[11px] sm:text-xs text-zinc-400 line-through">
                        {product.originalPrice.toLocaleString('ko-KR')}원
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
