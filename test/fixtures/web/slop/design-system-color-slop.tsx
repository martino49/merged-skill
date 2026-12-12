export default function Panel() {
  return (
    <section className="rounded-[8px] border border-[#E4E4E7] p-6 text-[16px] leading-7 text-[#4A6FA5]">
      <h2 className="text-[24px] font-semibold leading-tight text-[#18181B]">Invoices, agreed</h2>
      <p className="mt-2 text-[#26272C]">
        Every line item reconciled before it is sent, so the number on the invoice is the number
        both sides already agreed.
      </p>
    </section>
  );
}