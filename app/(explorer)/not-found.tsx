import Link from "next/link";

export default function ResourceNotFound() {
  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/55 px-5 backdrop-blur-sm">
      <section className="glass-panel w-full max-w-md rounded-2xl p-7 text-center">
        <p className="editorial-kicker text-[color:var(--accent)]">404 · Resource not found</p>
        <h1 className="editorial-title mt-3 text-2xl text-[color:var(--ink)]">没有找到这个地理资源</h1>
        <p className="mt-3 text-sm leading-6 text-[color:var(--ink-dim)]">
          链接中的城市、国家概览、地形或航线 ID 不存在，可能已更名或地址不完整。
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full border border-[color:var(--accent-line)] px-5 py-2 text-sm text-[color:var(--accent)] transition-colors hover:bg-[color:var(--accent-soft)]"
        >
          返回探索首页
        </Link>
      </section>
    </div>
  );
}
