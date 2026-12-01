import { Download, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resolveDocumentUrl } from "@/lib/desk-api";
import type { TravellerDocument } from "@/lib/travel-data";

export function DocumentPreviewModal({
  document: doc,
  memberName,
  onClose,
}: {
  document: TravellerDocument;
  memberName: string;
  onClose: () => void;
}) {
  const url = resolveDocumentUrl(doc.fileUrl);
  const isImage =
    (doc.mimeType ?? "").startsWith("image/") ||
    /\.(png|jpe?g|webp|gif)$/i.test(doc.fileName ?? doc.fileUrl ?? "");
  const isPdf =
    (doc.mimeType ?? "") === "application/pdf" ||
    /\.pdf$/i.test(doc.fileName ?? doc.fileUrl ?? "");

  return (
    <div
      className="modal-backdrop doc-preview-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="modal-dialog doc-preview-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={`Preview ${doc.label || doc.type}`}
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              {memberName} · {doc.type}
            </span>
            <h2>{doc.label || doc.type}</h2>
          </div>
          <div className="row-actions">
            {url && (
              <a
                className="doc-download-link"
                href={url}
                download={doc.fileName || `${memberName}-${doc.type}`}
                target="_blank"
                rel="noreferrer"
              >
                <Download size={14} /> Download
              </a>
            )}
            <Button variant="ghost" size="icon" aria-label="Close preview" onClick={onClose}>
              <X />
            </Button>
          </div>
        </div>

        <div className="doc-preview-meta">
          {doc.number && (
            <span>
              Number: <strong>{doc.number}</strong>
            </span>
          )}
          {doc.expiryDate && (
            <span>
              Expiry: <strong>{doc.expiryDate}</strong>
            </span>
          )}
          {doc.fileName && (
            <span>
              File: <strong>{doc.fileName}</strong>
            </span>
          )}
          <span>
            Saved: <strong>{doc.uploadedAt}</strong>
          </span>
        </div>

        <div className="doc-preview-stage">
          {url && isImage ? (
            <img src={url} alt={doc.label || doc.type} className="doc-preview-image" />
          ) : url && isPdf ? (
            <iframe
              src={url}
              title={doc.label || doc.type}
              className="doc-preview-frame"
            />
          ) : url ? (
            <div className="doc-preview-fallback">
              <FileText size={32} />
              <p>Preview not available for this file format.</p>
              <a
                className="doc-download-link"
                href={url}
                download={doc.fileName || `${memberName}-${doc.type}`}
                target="_blank"
                rel="noreferrer"
              >
                <Download size={14} /> Open / Download File
              </a>
            </div>
          ) : (
            <div className="doc-preview-fallback">
              <FileText size={32} />
              <p>Document number recorded without an attached scan.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
