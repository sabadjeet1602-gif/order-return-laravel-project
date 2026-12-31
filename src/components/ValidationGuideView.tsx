import {FilePlus2} from 'lucide-react';
import {VALIDATION_RULE_DOCS} from '../types/orderReturn';

interface ValidationGuideViewProps {
  onTryForm: () => void;
}

export function ValidationGuideView({onTryForm}: ValidationGuideViewProps) {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-900">
            Validation Rules & Error Messages
          </h1>
          <p className="mt-1 text-sm text-slate-500 max-w-2xl">
            Every form submission is validated identically on both the portal UI and server API using Laravel FormRequest conventions, returning field-level messages and HTTP 422 error bags.
          </p>
        </div>

        <button
          type="button"
          onClick={onTryForm}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <FilePlus2 className="w-4 h-4" aria-hidden="true" />
          <span>Test in Submit Return Form</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-4 py-3 whitespace-nowrap">Field Label</th>
                <th className="px-4 py-3 whitespace-nowrap">Laravel Rule String</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Validation Message Example</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {VALIDATION_RULE_DOCS.map((rule) => (
                <tr key={rule.field} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <div className="font-medium text-slate-900">{rule.label}</div>
                    <div className="font-mono text-xs text-slate-500">{rule.field}</div>
                  </td>
                  <td className="px-4 py-3 align-top font-mono text-xs text-blue-800 max-w-64 break-words">
                    {rule.laravelRules}
                  </td>
                  <td className="px-4 py-3 align-top text-slate-600 max-w-72">
                    {rule.description}
                  </td>
                  <td className="px-4 py-3 align-top text-xs text-red-700 font-medium">
                    {rule.exampleError}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
