import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Document } from '../index';

interface DocumentDropdownProps {
  documents: Document[];
  onSelect: (document: Document | null) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

const DocumentDropdown: React.FC<DocumentDropdownProps> = ({
  documents,
  onSelect,
  placeholder = 'Select a document...',
  className = '',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredDocuments = useMemo(() => {
    if (!searchTerm.trim()) {
      return documents;
    }
    const term = searchTerm.toLowerCase();
    return documents.filter(
      (doc) =>
        doc.description.toLowerCase().includes(term) ||
        doc.doctype.toLowerCase().includes(term)
    );
  }, [documents, searchTerm]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelect = (document: Document) => {
    setSelectedDocument(document);
    setSearchTerm(document.description);
    setIsOpen(false);
    onSelect(document);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    setIsOpen(true);
    
    // If input is cleared, clear selection
    if (!value.trim()) {
      setSelectedDocument(null);
      onSelect(null);
    }
  };

  const handleInputFocus = () => {
    setIsOpen(true);
  };

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      <div className="relative">
        <input
          type="text"
          value={selectedDocument ? selectedDocument.description : searchTerm}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
          <svg
            className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>

      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
          {filteredDocuments.length === 0 ? (
            <div className="px-4 py-2 text-gray-500 text-sm">No documents found</div>
          ) : (
            filteredDocuments.map((doc, index) => (
              <div
                key={`${doc.doctype}-${index}`}
                onClick={() => handleSelect(doc)}
                className={`px-4 py-2 cursor-pointer hover:bg-blue-50 transition-colors ${
                  selectedDocument?.doctype === doc.doctype ? 'bg-blue-100' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  {doc.logo && (
                    <img
                      src={doc.logo}
                      alt={doc.description}
                      className="w-8 h-8 object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  )}
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{doc.description}</div>
                    <div className="text-xs text-gray-500">{doc.doctype}</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default DocumentDropdown;

