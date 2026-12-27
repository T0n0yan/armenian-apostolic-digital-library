
export function HomeTitle() {
    return (<header className="relative z-5 -mt-[6px] grid justify-items-center px-2 pt-[32px] pb-0 text-center">
        {/* Տեսանելի վերնագիր չկա (տիրոջ որոշում). h1-ը՝ միայն էկրանի ընթերցիչների և որոնման համար */}
        <h1 className="sr-only">Apostolic.am — Հայաստանյայց Առաքելական Սուրբ Եկեղեցուն նվիրված</h1>
        <p className="hero-rise hero-rise-delay m-0 grid max-w-full justify-items-center gap-0.5 rounded-button border border-[rgb(217_181_111/38%)] bg-[linear-gradient(180deg,rgb(217_181_111/14%),rgb(217_181_111/5%))] px-3 py-1.5 min-[380px]:px-4 text-center text-gold-bright shadow-[inset_0_1px_0_rgb(255_255_255/14%)]">
            <span className="text-[clamp(8.5px,calc((100vw-80px)/28),14px)] leading-snug font-semibold whitespace-nowrap">Հայաստանյայց Առաքելական Սուրբ Եկեղեցուն</span>
            <span className="text-[0.6562rem] font-semibold tracking-[2px] text-gold uppercase">նվիրված</span>
        </p>
    </header>);
}

// Ինչ է անում այս ֆայլը. գլխավոր էջի վերևի «Հայաստանյայց Առաքելական Սուրբ Եկեղեցուն նվիրված» նշանը (հեռախոսում՝ մեկ տողով, առանց խաչերի, անկյունները՝ որոնման դաշտի պես) և էկրանի ընթերցիչի h1-ը. կանչում է routes/home.tsx-ը։
