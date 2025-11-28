import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Modal,
  ScrollView,
} from 'react-native';
import { Document } from '../index';

interface DocumentDropdownProps {
  documents: Document[];
  onSelect: (document: Document | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

const DocumentDropdown: React.FC<DocumentDropdownProps> = ({
  documents,
  onSelect,
  placeholder = 'Select a document...',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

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

  const handleSelect = (document: Document) => {
    setSelectedDocument(document);
    setSearchTerm(document.description);
    setIsOpen(false);
    onSelect(document);
  };

  const handleInputChange = (value: string) => {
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

  const renderDocumentItem = ({ item }: { item: Document }) => (
    <TouchableOpacity
      style={[
        styles.documentItem,
        selectedDocument?.doctype === item.doctype && styles.selectedDocumentItem,
      ]}
      onPress={() => handleSelect(item)}
    >
      <View style={styles.documentContent}>
        {item.logo && (
          <Image
            source={{ uri: item.logo }}
            style={styles.documentLogo}
            resizeMode="contain"
          />
        )}
        <View style={styles.documentTextContainer}>
          <Text style={styles.documentDescription}>{item.description}</Text>
          <Text style={styles.documentType}>{item.doctype}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={handleInputFocus}
        disabled={disabled}
        style={styles.inputContainer}
      >
        <TextInput
          style={[styles.input, disabled && styles.inputDisabled]}
          value={selectedDocument ? selectedDocument.description : searchTerm}
          onChangeText={handleInputChange}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          editable={!disabled}
        />
        <Text style={styles.arrow}>{isOpen ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      <Modal
        visible={isOpen && !disabled}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                value={searchTerm}
                onChangeText={handleInputChange}
                placeholder="Search documents..."
                placeholderTextColor="#9CA3AF"
                autoFocus={true}
              />
            </View>
            <ScrollView style={styles.listContainer}>
              {filteredDocuments.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No documents found</Text>
                </View>
              ) : (
                filteredDocuments.map((doc, index) => (
                  <View key={`${doc.doctype}-${index}`}>
                    {renderDocumentItem({ item: doc })}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    paddingVertical: 4,
  },
  inputDisabled: {
    backgroundColor: '#F3F4F6',
    color: '#6B7280',
  },
  arrow: {
    fontSize: 12,
    color: '#9CA3AF',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    width: '90%',
    maxHeight: '70%',
    overflow: 'hidden',
  },
  searchContainer: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    color: '#111827',
  },
  listContainer: {
    maxHeight: 400,
  },
  documentItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  selectedDocumentItem: {
    backgroundColor: '#DBEAFE',
  },
  documentContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  documentLogo: {
    width: 32,
    height: 32,
    marginRight: 12,
  },
  documentTextContainer: {
    flex: 1,
  },
  documentDescription: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  documentType: {
    fontSize: 12,
    color: '#6B7280',
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
  },
});

export default DocumentDropdown;

