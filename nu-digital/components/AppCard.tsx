
type AppCardProps = {
  name: string;
  description: string;
  icon: string;
  color: string;
  status?: string;
};

export default function AppCard({
  name,
  description,
  icon,
  color,
  status = "Em desenvolvimento",
}: AppCardProps) {
  const noAr = status === "No ar";
  return (
    <article className="group flex h-full min-h-60 flex-col justify-between rounded-3xl border border-black/10 bg-white/70 p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div>
        <div
          className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl text-2xl"
          style={{ backgroundColor: color }}
        >
          {icon}
        </div>

        <h3 className="text-2xl font-bold tracking-tight">
          {name}
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          {description}
        </p>
      </div>

      <span
        className={
          noAr
            ? "mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-[#82132D] px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white"
            : "mt-6 text-xs font-semibold uppercase tracking-widest text-[#82132D]"
        }
      >
        {noAr && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
        {status}
      </span>
    </article>
  );
}
