import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-custom-gold font-bold tracking-widest uppercase text-xs mb-3">404</p>
      <h1 className="font-serif text-3xl md:text-5xl text-custom-forest font-bold mb-4">
        Страницата не е намерена
      </h1>
      <p className="text-custom-charcoal/80 max-w-md mb-8 text-sm md:text-base">
        Търсеният продукт или страница не съществува или е премахнат. / The requested page or product could not be found.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <Link
          href="/bg/catalogue"
          className="px-6 py-3 bg-custom-forest hover:bg-custom-forest/90 text-white font-bold text-xs tracking-widest uppercase rounded transition-colors"
        >
          Към каталога
        </Link>
        <Link
          href="/bg"
          className="px-6 py-3 border border-custom-forest text-custom-forest hover:bg-custom-forest hover:text-white font-bold text-xs tracking-widest uppercase rounded transition-colors"
        >
          Начало
        </Link>
      </div>
    </div>
  );
}
