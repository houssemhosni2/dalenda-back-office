import Image from "next/image";

export default function Logo() {
  return (
    <>
      {/* Full wordmark — shown when the sidebar is expanded */}
      <Image
        src="/logo2.svg"
        width={200}
        height={100}
        className="me-1 size-38 pl-6 rounded-[5px] transition-all group-data-[collapsible=icon]:hidden"
        alt="Dalenda logo"
      />
      {/* Icon only — swapped in when the sidebar collapses to icon-only */}
      <Image
        src="/logo4.svg"
        width={32}
        height={32}
        className="hidden rounded-[5px] transition-all group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:block group-data-[collapsible=icon]:size-6"
        alt="Dalenda logo"
      />
    </>
  );
}
