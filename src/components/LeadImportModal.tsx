import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { exportLeadsCsv, parseImportedLeadsCsv } from "@/lib/lead-utils";
import type { Lead } from "@/lib/travel-data";

const SAMPLE_CSV = `Name,Phone,Destination,Budget,Travellers,Source,Owner,FollowUp,Notes
Rohan Verma,+91 98400 11223,Bali,180000,2,Instagram,Irfan,04 Dec 2026,Honeymoon private pool villa
Meera Krishnan,+91 98200 55441,Dubai,145000,3,Website,Sales Desk,03 Dec 2026,Family trip with Desert Safari`;

export function LeadImportModal({
  leads,
  createdAtLabel,
  defaultFollowUpLabel,
  onImport,
  onCancel,
}: {
  leads: Lead[];
  createdAtLabel: string;
  defaultFollowUpLabel: string;
  onImport: (importedLeads: Lead[], skipped: number) => void;
  onCancel: () => void;
}) {
  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState("");

  const existingIds = useMemo(() => leads.map((item) => item.id), [leads]);
  const parsed = useMemo(
    () =>
      parseImportedLeadsCsv({
        rawText,
        existingIds,
        createdAtLabel,
        defaultFollowUpLabel,
      }),
    [createdAtLabel, defaultFollowUpLabel, existingIds, rawText],
  );

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setRawText(typeof reader.result === "string" ? reader.result : "");
    };
    reader.readAsText(file);
  };

  const downloadCsv = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (parsed.leads.length === 0) return;
    onImport(parsed.leads, parsed.skipped);
  };

  return (
    <form className="lead-import-form" onSubmit={handleSubmit}>
      <div className="lead-import-toolbar">
        <label className="lead-import-upload">
          <Upload size={14} />
          <span>{fileName ? fileName : "Choose CSV file"}</span>
          <input type="file" accept=".csv,.txt,.tsv" onChange={handleFileChange} hidden />
        </label>
        <div className="lead-import-links">
          <button
            type="button"
            className="followup-preset-btn"
            onClick={() => setRawText(SAMPLE_CSV)}
          >
            <FileSpreadsheet size={12} /> Load sample rows
          </button>
          <button
            type="button"
            className="followup-preset-btn"
            onClick={() => downloadCsv(exportLeadsCsv(leads), "shiv-leads.csv")}
          >
            <Download size={12} /> Export current CSV
          </button>
        </div>
      </div>

      <label className="field-label">
        Paste CSV or spreadsheet rows (Name, Phone, Destination, Budget, Travellers, Source, Owner, FollowUp, Notes)
        <textarea
          className="field-control lead-import-textarea"
          rows={7}
          value={rawText}
          onChange={(event) => setRawText(event.target.value)}
          placeholder={SAMPLE_CSV}
        />
      </label>

      {rawText.trim().length > 0 && (
        <div className="lead-import-preview">
          <strong>
            {parsed.leads.length} lead{parsed.leads.length === 1 ? "" : "s"} ready to import
          </strong>
          {parsed.skipped > 0 && (
            <span className="muted-copy"> · {parsed.skipped} row(s) skipped (missing name)</span>
          )}
        </div>
      )}

      <div className="modal-footer">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="button-hero" disabled={parsed.leads.length === 0}>
          <Upload size={14} /> Import {parsed.leads.length > 0 ? `${parsed.leads.length} ` : ""}Leads
        </Button>
      </div>
    </form>
  );
}
