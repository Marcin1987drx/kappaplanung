'use client';

import { useState, useEffect } from 'react';
import { Link2, FileText, Tag, Calendar, ArrowRight } from 'lucide-react';

interface RelatedDocument {
  id: string;
  nazwa: string;
  kategoria: string;
  score: number;
  reasons: string[];
  projekt?: { id: string; nazwa: string };
  czesc?: { id: string; nazwa: string };
  tagi: Array<{ id: string; nazwa: string; kolor: string }>;
  createdAt: string;
}

interface RelatedDocumentsProps {
  documentId: string;
  onDocumentClick?: (doc: RelatedDocument) => void;
}

export function RelatedDocuments({ documentId, onDocumentClick }: RelatedDocumentsProps) {
  const [related, setRelated] = useState<RelatedDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentDoc, setCurrentDoc] = useState<any>(null);

  useEffect(() => {
    fetchRelated();
  }, [documentId]);

  const fetchRelated = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/dokumenty/${documentId}/related`);
      const data = await res.json();
      setRelated(data.related || []);
      setCurrentDoc(data.dokument);
    } catch (error) {
      console.error('Błąd pobierania powiązanych dokumentów:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="text-center py-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
      </div>
    );
  }

  if (related.length === 0) {
    return (
      <div className="text-center py-6 text-gray-500">
        <Link2 className="w-10 h-10 mx-auto mb-2 text-gray-300" />
        <p className="text-sm">Brak powiązanych dokumentów</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-gray-900 flex items-center gap-2">
        <Link2 className="w-5 h-5" />
        Powiązane dokumenty
        <span className="text-sm font-normal text-gray-500">({related.length})</span>
      </h3>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {related.map((doc) => (
          <div
            key={doc.id}
            onClick={() => onDocumentClick?.(doc)}
            className="p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <h4 className="font-medium text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                    {doc.nazwa}
                  </h4>
                </div>

                {/* Powody powiązania */}
                <div className="flex flex-wrap gap-1 mb-2">
                  {doc.reasons.slice(0, 3).map((reason, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full"
                    >
                      {reason}
                    </span>
                  ))}
                </div>

                {/* Tagi */}
                {doc.tagi.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {doc.tagi.slice(0, 3).map((tag) => (
                      <span
                        key={tag.id}
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: `${tag.kolor}20`,
                          color: tag.kolor,
                        }}
                      >
                        #{tag.nazwa}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Score indicator */}
              <div className="flex-shrink-0 text-right">
                <div className="text-lg font-bold text-blue-600">{doc.score}</div>
                <div className="text-xs text-gray-500">dopasowanie</div>
              </div>
            </div>

            {/* Projekt/część info */}
            {(doc.projekt || doc.czesc) && (
              <div className="mt-2 pt-2 border-t border-gray-100 text-xs text-gray-500 flex items-center gap-2">
                {doc.projekt && <span>📁 {doc.projekt.nazwa}</span>}
                {doc.czesc && <span>📦 {doc.czesc.nazwa}</span>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
