import React, { useState, useEffect } from 'react';
import { DocumentField } from '../index';

interface DynamicFormFieldsProps {
  fields: DocumentField[];
  values: Record<string, string>;
  onChange: (values: Record<string, string>) => void;
  className?: string;
  showLabels?: boolean;
}

const DynamicFormFields: React.FC<DynamicFormFieldsProps> = ({
  fields,
  values,
  onChange,
  className = '',
  showLabels = true,
}) => {
  const [localValues, setLocalValues] = useState<Record<string, string>>(values);

  useEffect(() => {
    // Reset values when fields change
    const newValues: Record<string, string> = {};
    fields.forEach((field) => {
      newValues[field.paramname] = values[field.paramname] || '';
    });
    setLocalValues(newValues);
    onChange(newValues);
  }, [fields]);

  const handleFieldChange = (paramname: string, value: string) => {
    const newValues = { ...localValues, [paramname]: value };
    setLocalValues(newValues);
    onChange(newValues);
  };

  const validateField = (field: DocumentField, value: string): string | null => {
    if (!value.trim() && field.example) {
      return `${field.label} is required`;
    }
    return null;
  };

  if (fields.length === 0) {
    return (
      <div className={`text-gray-500 text-sm ${className}`}>
        No fields available for this document
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {fields.map((field) => {
        const fieldValue = localValues[field.paramname] || '';
        const error = validateField(field, fieldValue);

        // If field has valuelist, render as dropdown
        if (field.valuelist && field.valuelist.length > 0) {
          return (
            <div key={field.paramname} className="w-full">
              {showLabels && (
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field.label}
                  {field.example && <span className="text-red-500 ml-1">*</span>}
                </label>
              )}
              <select
                value={fieldValue}
                onChange={(e) => handleFieldChange(field.paramname, e.target.value)}
                className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  error ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">Select {field.label}</option>
                {field.valuelist.map((option, index) => (
                  <option key={index} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
              {field.example && !error && (
                <p className="mt-1 text-xs text-gray-500">Example: {field.example}</p>
              )}
            </div>
          );
        }

        // Regular text input
        return (
          <div key={field.paramname} className="w-full">
            {showLabels && (
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {field.label}
                {field.example && <span className="text-red-500 ml-1">*</span>}
              </label>
            )}
            <input
              type="text"
              value={fieldValue}
              onChange={(e) => handleFieldChange(field.paramname, e.target.value)}
              placeholder={field.example || `Enter ${field.label}`}
              className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                error ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
            {field.example && !error && (
              <p className="mt-1 text-xs text-gray-500">Example: {field.example}</p>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default DynamicFormFields;

