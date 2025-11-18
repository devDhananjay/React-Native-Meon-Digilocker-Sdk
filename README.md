# Meon DigiLocker SDK

An npm package for integrating Meon DigiLocker APIs with dynamic form fields, validation, and searchable document dropdowns.

## Installation

```bash
npm install meon-digilocker-sdk
```

## Features

- ✅ 6 Complete API integrations
- ✅ Dynamic form fields based on document selection
- ✅ Searchable document dropdown
- ✅ Comprehensive validation
- ✅ TypeScript support
- ✅ React components included
- ✅ Dynamic client credentials support

## Quick Start

### Basic Usage

```javascript
import MeonDigilockerSDK from 'meon-digilocker-sdk';

// Initialize SDK with your credentials
const sdk = new MeonDigilockerSDK('democapital', 'cy7Kw2rWqdzVo2KPxlU0ymd9uRQKPSsb');

// Get access token
const tokenResponse = await sdk.getAccessToken();
console.log(tokenResponse.client_token, tokenResponse.state);
```

### React Component Usage

```jsx
import React, { useState, useEffect } from 'react';
import MeonDigilockerSDK, { DocumentDropdown, DynamicFormFields } from 'meon-digilocker-sdk';

function DigilockerForm() {
  const [sdk] = useState(() => new MeonDigilockerSDK('democapital', 'cy7Kw2rWqdzVo2KPxlU0ymd9uRQKPSsb'));
  const [issuers, setIssuers] = useState([]);
  const [selectedIssuer, setSelectedIssuer] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [fields, setFields] = useState([]);
  const [fieldValues, setFieldValues] = useState({});

  // Load issuers
  useEffect(() => {
    sdk.getSelectedIssuers(2).then(response => {
      setIssuers(response.selected_issuers);
    });
  }, []);

  // Load documents when issuer is selected
  useEffect(() => {
    if (selectedIssuer) {
      sdk.getDocuments(selectedIssuer.orgid).then(response => {
        setDocuments(response.issuers_documents);
      });
    }
  }, [selectedIssuer]);

  // Load fields when document is selected
  useEffect(() => {
    if (selectedDocument && selectedIssuer) {
      sdk.getDocumentFields(
        selectedIssuer.name,
        selectedDocument.doctype,
        selectedIssuer.orgid
      ).then(response => {
        setFields(response.digilocker_fields);
        // Reset field values
        const initialValues = {};
        response.digilocker_fields.forEach(field => {
          initialValues[field.paramname] = '';
        });
        setFieldValues(initialValues);
      });
    }
  }, [selectedDocument, selectedIssuer]);

  const handleSubmit = async () => {
    try {
      // Get access token first
      const tokenResponse = await sdk.getAccessToken();
      
      // Prepare document data
      const digilockerDocument = {
        select_issuer: selectedIssuer.name,
        select_docuement: selectedDocument.doctype,
        orgid: selectedIssuer.orgid,
        doctype: selectedDocument.doctype,
        ...fieldValues,
      };

      // Submit documents
      const submitResponse = await sdk.submitDocuments({
        selected_issuer: selectedIssuer.name,
        get_documents: selectedDocument.doctype,
        digilocker_documents: [digilockerDocument],
      });

      // Open webview with the URL
      window.open(submitResponse.url, '_blank');
      
      // After webview success, call sendEntireData
      // const finalResponse = await sdk.sendEntireData({
      //   client_token: tokenResponse.client_token,
      //   state: tokenResponse.state,
      //   status: true,
      // });
    } catch (error) {
      console.error('Error:', error.message);
    }
  };

  return (
    <div className="p-4">
      <h2>DigiLocker Document Verification</h2>
      
      {/* Issuer Selection */}
      <div className="mb-4">
        <label>Select Issuer</label>
        <select
          value={selectedIssuer?.issuerid || ''}
          onChange={(e) => {
            const issuer = issuers.find(i => i.issuerid === e.target.value);
            setSelectedIssuer(issuer);
            setSelectedDocument(null);
            setFields([]);
            setFieldValues({});
          }}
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
          <label>Select Document</label>
          <DocumentDropdown
            documents={documents}
            onSelect={(doc) => {
              setSelectedDocument(doc);
              setFields([]);
              setFieldValues({});
            }}
            placeholder="Search and select a document..."
          />
        </div>
      )}

      {/* Dynamic Form Fields */}
      {selectedDocument && fields.length > 0 && (
        <div className="mb-4">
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
          className="px-4 py-2 bg-blue-500 text-white rounded"
        >
          Submit
        </button>
      )}
    </div>
  );
}

export default DigilockerForm;
```

## API Reference

### Constructor

```javascript
const sdk = new MeonDigilockerSDK(companyName, secretToken);
```

- `companyName` (string, required): Your company name
- `secretToken` (string, required): Your secret token

### Methods

#### 1. getAccessToken()

Get access token and state for authentication.

```javascript
const response = await sdk.getAccessToken();
// Returns: { client_token, state, status }
```

#### 2. getSelectedIssuers(position?)

Get list of available issuers.

```javascript
const response = await sdk.getSelectedIssuers(2);
// Returns: { selected_issuers: [...] }
```

#### 3. getDocuments(orgId)

Get list of documents for a specific organization.

```javascript
const response = await sdk.getDocuments('000027');
// Returns: { issuers_documents: [...], success: true }
```

#### 4. getDocumentFields(issuerName, doctype, orgId)

Get form fields for a specific document type.

```javascript
const response = await sdk.getDocumentFields(
  'Central Board of Secondary Education',
  'SSCER',
  '000027'
);
// Returns: { digilocker_fields: [...], doctype, org_id }
```

#### 5. submitDocuments(params, companyPath?)

Submit document data and get redirect URL for webview.

```javascript
const response = await sdk.submitDocuments({
  selected_issuer: 'Central Board of Secondary Education',
  get_documents: 'SSCER',
  digilocker_documents: [{
    select_issuer: 'Central Board of Secondary Education',
    select_docuement: 'SSCER',
    orgid: '000027',
    doctype: 'SSCER',
    rollno: '1100040',
    year: '20XX',
  }],
}, 'shashank');
// Returns: { message, redirect, success, url }
```

#### 6. sendEntireData(params)

Get final document data after webview success.

```javascript
const response = await sdk.sendEntireData({
  client_token: 'DDA5FAB5E5594D6687CE279C643476A8',
  state: '84B7B7108D8C46798E1766FC954EBA41',
  status: true,
});
// Returns: { code, data: {...}, msg, status, success }
```

## React Components

### DocumentDropdown

Searchable dropdown for selecting documents.

**Props:**
- `documents` (Document[]): Array of document objects
- `onSelect` (function): Callback when document is selected
- `placeholder` (string): Placeholder text
- `className` (string): Additional CSS classes
- `disabled` (boolean): Disable the dropdown

### DynamicFormFields

Dynamic form fields based on document selection.

**Props:**
- `fields` (DocumentField[]): Array of field definitions
- `values` (Record<string, string>): Current field values
- `onChange` (function): Callback when values change
- `className` (string): Additional CSS classes
- `showLabels` (boolean): Show field labels

## Validation

The SDK includes comprehensive validation for all inputs:

- Company name validation
- Secret token validation
- Organization ID validation (6 digits)
- Document type validation
- Issuer name validation
- Document fields validation
- Client token and state validation

All methods throw descriptive errors if validation fails.

## Error Handling

All API methods throw errors that can be caught:

```javascript
try {
  const response = await sdk.getAccessToken();
} catch (error) {
  console.error('Error:', error.message);
}
```

## License

MIT

## Support

For issues and questions, please contact support.

