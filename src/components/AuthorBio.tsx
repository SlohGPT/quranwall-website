import { Link } from 'react-router-dom';

export default function AuthorBio() {
  return (
    <aside className="qa-who">
      <Link
        to="/about/karol-billik"
        aria-hidden="true"
        tabIndex={-1}
        className="w-16 h-16 rounded-full bg-brand flex items-center justify-center text-brand-ink text-2xl font-bold shrink-0 hover:scale-105 transition-transform"
      >
        KB
      </Link>
      <div>
        <Link to="/about/karol-billik" className="text-white font-semibold md:text-[18px] hover:text-brand transition-colors">
          Karol Billik
        </Link>
        <p className="text-white/75 text-sm md:text-[18px] leading-relaxed">
          Founder of QuranWall. Building iPhone tools that turn ordinary phone moments into moments with Allah.{' '}
          <Link to="/about/karol-billik" className="text-brand hover:text-brand-light underline underline-offset-2">
            More about Karol →
          </Link>
        </p>
      </div>
    </aside>
  );
}
