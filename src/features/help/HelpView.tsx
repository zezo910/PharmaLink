import { Disclaimer } from '../../components/Disclaimer';

const FAQ = [
  {
    q: 'How do I reserve a medicine?',
    a: 'Search for it, open it, and press “Reserve here” next to a pharmacy that has it. Choose 1 to 3 packs. You get a 6-character pickup code. The pharmacy accepts or rejects the request, and you pay at the counter when you collect.',
  },
  {
    q: 'What do the reservation statuses mean?',
    a: 'Waiting for the pharmacy: sent, not answered yet. Accepted: the packs are set aside for you; bring your code. Collected: you picked it up. Rejected: the pharmacy could not keep it, with the reason. Cancelled: you or the pharmacy cancelled it.',
  },
  {
    q: 'Why can’t I reserve some medicines?',
    a: 'Prescription and controlled medicines cannot be reserved online. You can still see where they are available, then take your prescription to the pharmacy.',
  },
  {
    q: 'How fresh is the stock information?',
    a: 'Each pharmacy updates its own stock. Next to every number we show when it was last updated. If it was not updated for a day or more, call the pharmacy before you go.',
  },
  {
    q: 'What is an “equivalent”?',
    a: 'A medicine with the same active ingredient, the same strength and the same form. A different strength is listed separately and needs your doctor’s approval. PharmaLink never switches a medicine for you.',
  },
  {
    q: 'Is this data real?',
    a: 'No. This is the Phase 1 demo of a CSCI313 course project. The pharmacies, prices and stock are invented for the demo.',
  },
];

export function HelpView() {
  return (
    <div className="space-y-5 pb-12 max-w-3xl">
      <div>
        <h1 className="font-display text-[22px] font-extrabold text-[#0E2431]">Help</h1>
        <p className="text-[13.5px] text-[#5B7280]">How PharmaLink works.</p>
      </div>
      <dl className="space-y-3">
        {FAQ.map((item) => (
          <div key={item.q} className="rounded-2xl border border-[#E3EBF0] bg-white p-4">
            <dt className="font-display text-[14.5px] font-bold text-[#0E2431]">{item.q}</dt>
            <dd className="mt-1.5 text-[13.5px] leading-relaxed text-[#3D5564]">{item.a}</dd>
          </div>
        ))}
      </dl>
      <Disclaimer />
    </div>
  );
}
