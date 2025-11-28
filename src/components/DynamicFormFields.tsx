import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Platform,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { DocumentField } from '../index';

interface DynamicFormFieldsProps {
  fields: DocumentField[];
  values: Record<string, string>;
  onChange: (values: Record<string, string>) => void;
  showLabels?: boolean;
}

const DynamicFormFields: React.FC<DynamicFormFieldsProps> = ({
  fields,
  values,
  onChange,
  showLabels = true,
}) => {
  const [localValues, setLocalValues] = useState<Record<string, string>>(values);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    // Reset values when fields change
    const newValues: Record<string, string> = {};
    fields.forEach((field, index) => {
      const paramname = field?.paramname || `field_${index}`;
      newValues[paramname] = values[paramname] || '';
    });
    setLocalValues(newValues);
    onChange(newValues);
    setErrors({});
  }, [fields]);

  const handleFieldChange = (paramname: string, value: string) => {
    const newValues = { ...localValues, [paramname]: value };
    setLocalValues(newValues);
    onChange(newValues);
    
    // Clear error when user starts typing
    if (errors[paramname]) {
      const newErrors = { ...errors };
      delete newErrors[paramname];
      setErrors(newErrors);
    }
  };

  // Helper function to normalize valuelist to an array
  const normalizeValuelist = (valuelist: string[] | string | null | undefined): string[] => {
    if (!valuelist) return [];
    if (Array.isArray(valuelist)) return valuelist;
    if (typeof valuelist === 'string') {
      // If it's an empty string, return empty array
      if (valuelist.trim() === '') return [];
      // Split comma-separated values and trim each value
      return valuelist.split(',').map(v => v.trim()).filter(v => v.length > 0);
    }
    return [];
  };

  const validateField = (field: DocumentField, value: string): string | null => {
    if (!value.trim() && field?.example) {
      return `${field?.label || 'Field'} is required`;
    }
    return null;
  };

  if (fields.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No fields available for this document</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {fields.map((field, index) => {
        const paramname = field?.paramname || `field_${index}`;
        const fieldValue = localValues[paramname] || '';
        const error = validateField(field, fieldValue);
        const hasError = !!error;

        // Normalize valuelist to array
        const valuelistArray = normalizeValuelist(field?.valuelist);

        // If field has valuelist, render as Picker
        if (valuelistArray && valuelistArray.length > 0) {
          return (
            <View key={paramname} style={styles.fieldContainer}>
              {showLabels && (
                <Text style={styles.label}>
                  {field?.label || 'Field'}
                  {field?.example && <Text style={styles.required}> *</Text>}
                </Text>
              )}
              {Platform.OS === 'ios' ? (
                <View style={[styles.pickerContainer, hasError && styles.inputError]}>
                  <Picker
                    selectedValue={fieldValue}
                    onValueChange={(value) => handleFieldChange(paramname, value)}
                    style={styles.picker}
                  >
                    <Picker.Item label={`Select ${field?.label || 'Field'}`} value="" />
                    {valuelistArray?.map((option, index) => (
                      <Picker.Item key={index} label={option} value={option} />
                    ))}
                  </Picker>
                </View>
              ) : (
                <View style={[styles.pickerContainer, hasError && styles.inputError]}>
                  <Picker
                    selectedValue={fieldValue}
                    onValueChange={(value) => handleFieldChange(paramname, value)}
                    style={styles.picker}
                  >
                    <Picker.Item label={`Select ${field?.label || 'Field'}`} value="" />
                    {valuelistArray?.map((option, index) => (
                      <Picker.Item key={index} label={option} value={option} />
                    ))}
                  </Picker>
                </View>
              )}
              {error && <Text style={styles.errorText}>{error}</Text>}
              {field?.example && !error && (
                <Text style={styles.exampleText}>Example: {field.example}</Text>
              )}
            </View>
          );
        }

        // Regular text input
        return (
          <View key={paramname} style={styles.fieldContainer}>
            {showLabels && (
              <Text style={styles.label}>
                {field?.label || 'Field'}
                {field?.example && <Text style={styles.required}> *</Text>}
              </Text>
            )}
            <TextInput
              style={[styles.input, hasError && styles.inputError]}
              value={fieldValue}
              onChangeText={(value) => handleFieldChange(field?.paramname || '', value)}
              placeholder={field?.example || `Enter ${field?.label || 'Field'}`}
              placeholderTextColor="#9CA3AF"
            />
            {error && <Text style={styles.errorText}>{error}</Text>}
            {field?.example && !error && (
              <Text style={styles.exampleText}>Example: {field.example}</Text>
            )}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  fieldContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#EF4444',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  picker: {
    height: Platform.OS === 'ios' ? 200 : 50,
    color: '#111827',
  },
  errorText: {
    marginTop: 4,
    fontSize: 12,
    color: '#EF4444',
  },
  exampleText: {
    marginTop: 4,
    fontSize: 12,
    color: '#6B7280',
  },
  emptyContainer: {
    padding: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
  },
});

export default DynamicFormFields;

