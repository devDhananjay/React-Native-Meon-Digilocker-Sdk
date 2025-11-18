import React, { useState, useEffect } from 'react';
import MeonDigilockerSDK, { DocumentDropdown, DynamicFormFields, Issuer, Document, DocumentField } from '../src/index';

/**
 * Example usage of Meon DigiLocker SDK
 * This demonstrates how to integrate the SDK in a React application
 */
function DigilockerForm() {
  // Initialize SDK with dynamic credentials
  const [sdk] = useState(() => 
    new MeonDigilockerSDK('democapital', 'cy7Kw2rWqdzVo2KPxlU0ymd9uRQKPSsb')
  );
  
  const [issuers, setIssuers] = useState<Issuer[]>([]);
  const [selectedIssuer, setSelectedIssuer] = useState<Issuer | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [fields, setFields] = useState<DocumentField[]>([]);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load issuers on component mount
  useEffect(() => {
    const loadIssuers = async () => {
      try {
        setLoading(true);
        const response = await sdk.getSelectedIssuers(2);
        setIssuers(response.selected_issuers);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadIssuers();
  }, []);

  // Load documents when issuer is selected
  useEffect(() => {
    if (selectedIssuer) {
      const loadDocuments = async () => {
        try {
          setLoading(true);
          const response = await sdk.getDocuments(selectedIssuer.orgid);
          setDocuments(response.issuers_documents);
        } catch (err: any) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      };
      loadDocuments();
    }
  }, [selectedIssuer]);

  // Load fields when document is selected
  useEffect(() => {
    if (selectedDocument && selectedIssuer) {
      const loadFields = async () => {
        try {
          setLoading(true);
          const response = await sdk.getDocumentFields(
            selectedIssuer.name,
            selectedDocument.doctype,
            selectedIssuer.orgid
          );
          setFields(response.digilocker_fields);
          
          // Reset field values when document changes
          const initialValues: Record<string, string> = {};
          response.digilocker_fields.forEach(field => {
            initialValues[field.paramname] = '';
          });
          setFieldValues(initialValues);
        } catch (err: any) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      };
      loadFields();
    }
  }, [selectedDocument, selectedIssuer]);

  const handleSubmit = async () => {
    if (!selectedDocument || !selectedIssuer || fields.length === 0) {
      setError('Please fill all required fields');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Step 1: Get access token
      const tokenResponse = await sdk.getAccessToken();
      
      // Step 2: Prepare document data with dynamic fields
      const digilockerDocument: any = {
        select_issuer: selectedIssuer.name,
        select_docuement: selectedDocument.doctype,
        orgid: selectedIssuer.orgid,
        doctype: selectedDocument.doctype,
        ...fieldValues, // Include all dynamic field values
      };

      // Step 3: Submit documents
      const submitResponse = await sdk.submitDocuments({
        selected_issuer: selectedIssuer.name,
        get_documents: selectedDocument.doctype,
        digilocker_documents: [digilockerDocument],
      });

      // Step 4: Open webview with the URL
      // In a real application, you might want to use a webview component
      const webviewWindow = window.open(submitResponse.url, '_blank', 'width=800,height=600');
      
      // Step 5: Listen for webview completion (this is a simplified example)
      // In production, you would implement proper webview message handling
      const checkWebviewComplete = setInterval(async () => {
        try {
          // After webview success, call sendEntireData
          const finalResponse = await sdk.sendEntireData({
            client_token: tokenResponse.client_token,
            state: tokenResponse.state,
            status: true,
          });
          
          console.log('Document data received:', finalResponse.data);
          clearInterval(checkWebviewComplete);
          alert('Document verification completed successfully!');
        } catch (err) {
          // Webview might not be complete yet, continue checking
        }
      }, 2000);

      // Cleanup interval after 5 minutes
      setTimeout(() => {
        clearInterval(checkWebviewComplete);
      }, 300000);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white shadow-lg rounded-lg">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">DigiLocker Document Verification</h2>
      
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* Issuer Selection */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Issuer <span className="text-red-500">*</span>
        </label>
        <select
          value={selectedIssuer?.issuerid || ''}
          onChange={(e) => {
            const issuer = issuers.find(i => i.issuerid === e.target.value);
            setSelectedIssuer(issuer || null);
            setSelectedDocument(null);
            setFields([]);
            setFieldValues({});
          }}
          disabled={loading}
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
        >
          <option value="">--Select Issuer--</option>
          {issuers.map(issuer => (
            <option key={issuer.issuerid} value={issuer.issuerid}>
              {issuer.name}
            </option>
          ))}
        </select>
      </div>

      {/* Document Selection (Searchable) */}
      {selectedIssuer && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Document <span className="text-red-500">*</span>
          </label>
          <DocumentDropdown
            documents={documents}
            onSelect={(doc) => {
              setSelectedDocument(doc);
              setFields([]);
              setFieldValues({});
            }}
            placeholder="Search and select a document..."
            disabled={loading}
          />
        </div>
      )}

      {/* Dynamic Form Fields */}
      {selectedDocument && fields.length > 0 && (
        <div className="mb-4">
          <h3 className="text-lg font-semibold mb-3 text-gray-700">Document Details</h3>
          <DynamicFormFields
            fields={fields}
            values={fieldValues}
            onChange={(values) => setFieldValues(values)}
          />
        </div>
      )}

      {/* Submit Button */}
      {selectedDocument && fields.length > 0 && (
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full px-6 py-3 bg-blue-500 text-white font-medium rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Processing...' : 'Submit & Verify'}
        </button>
      )}

      {loading && (
        <div className="mt-4 text-center text-gray-600">
          Loading...
        </div>
      )}
    </div>
  );
}

export default DigilockerForm;

