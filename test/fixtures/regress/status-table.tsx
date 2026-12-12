// Fixture for the batch-3 over-reach regression (repeated-container-text):
// a legitimate three-row status table, twice - once bare and once inside a
// card-shaped wrapper. A column of the same status value is a data table
// reporting a fact, not a label wired into every slot of a template, so this
// file must carry no finding from that rule.
export default function Regions() {
  return (
    <main className="px-6 py-12">
      <table className="w-full text-sm">
        <caption className="text-left text-zinc-500">Edge regions</caption>
        <thead>
          <tr>
            <th className="text-zinc-500">Region</th>
            <th className="text-zinc-500">Cache</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="text-zinc-700">us-east</td>
            <td className="text-zinc-700">Active</td>
          </tr>
          <tr>
            <td className="text-zinc-700">us-west</td>
            <td className="text-zinc-700">Active</td>
          </tr>
          <tr>
            <td className="text-zinc-700">eu-central</td>
            <td className="text-zinc-700">Active</td>
          </tr>
        </tbody>
      </table>

      <section className="mt-8 rounded-xl border border-zinc-200 p-6">
        <h2 className="text-lg font-semibold text-zinc-900">Origins</h2>
        <table className="w-full text-sm">
          <tbody>
            <tr>
              <td className="text-zinc-600">cdn-a</td>
              <td className="text-zinc-600">Healthy</td>
            </tr>
            <tr>
              <td className="text-zinc-600">cdn-b</td>
              <td className="text-zinc-600">Healthy</td>
            </tr>
            <tr>
              <td className="text-zinc-600">cdn-c</td>
              <td className="text-zinc-600">Healthy</td>
            </tr>
          </tbody>
        </table>
      </section>
    </main>
  );
}