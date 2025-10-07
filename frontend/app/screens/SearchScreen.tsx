import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import {
  Searchbar,
  Card,
  Chip,
  Button,
  TextInput,
  SegmentedButtons,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

const PROVINCES = [
  'Maputo Cidade', 'Maputo Província', 'Gaza', 'Inhambane', 'Sofala',
  'Manica', 'Tete', 'Zambézia', 'Nampula', 'Cabo Delgado', 'Niassa'
];

const PROPERTY_TYPES = [
  { key: 'apartment', label: 'Apartamento', icon: 'apartment' },
  { key: 'vivenda', label: 'Vivenda', icon: 'home' },
  { key: 'hotel', label: 'Hotel', icon: 'bed' },
  { key: 'office', label: 'Escritório', icon: 'office-building' },
  { key: 'shop', label: 'Loja', icon: 'store' },
  { key: 'warehouse', label: 'Armazém', icon: 'warehouse' },
  { key: 'cowork', label: 'Cowork', icon: 'domain' },
  { key: 'machamba', label: 'Machamba', icon: 'nature' },
  { key: 'terrain', label: 'Terreno', icon: 'map-marker-outline' },
  { key: 'other', label: 'Outro', icon: 'home-outline' },
];

const CONDITIONS = [
  { key: 'new', label: 'Novo' },
  { key: 'used', label: 'Usado' },
  { key: 'under_construction', label: 'Em Construção' },
];

export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [listingType, setListingType] = useState('');
  const [selectedProvince, setSelectedProvince] = useState('');
  const [selectedPropertyTypes, setSelectedPropertyTypes] = useState<string[]>([]);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState({
    min: '',
    max: '',
  });
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');

  const togglePropertyType = (type: string) => {
    if (selectedPropertyTypes.includes(type)) {
      setSelectedPropertyTypes(selectedPropertyTypes.filter(t => t !== type));
    } else {
      setSelectedPropertyTypes([...selectedPropertyTypes, type]);
    }
  };

  const toggleCondition = (condition: string) => {
    if (selectedConditions.includes(condition)) {
      setSelectedConditions(selectedConditions.filter(c => c !== condition));
    } else {
      setSelectedConditions([...selectedConditions, condition]);
    }
  };

  const handleSearch = () => {
    const searchParams = {
      query: searchQuery,
      listing_type: listingType,
      province: selectedProvince,
      property_types: selectedPropertyTypes,
      conditions: selectedConditions,
      min_price: priceRange.min ? parseFloat(priceRange.min) : undefined,
      max_price: priceRange.max ? parseFloat(priceRange.max) : undefined,
      bedrooms: bedrooms ? parseInt(bedrooms) : undefined,
      bathrooms: bathrooms ? parseInt(bathrooms) : undefined,
    };

    // Here you would make an API call with the search parameters
    Alert.alert('Pesquisa', 'Funcionalidade de pesquisa será implementada na próxima fase');
    console.log('Search params:', searchParams);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setListingType('');
    setSelectedProvince('');
    setSelectedPropertyTypes([]);
    setSelectedConditions([]);
    setPriceRange({ min: '', max: '' });
    setBedrooms('');
    setBathrooms('');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        {/* Search Bar */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Busca Geral</Text>
            <Searchbar
              placeholder="Digite palavras-chave..."
              onChangeText={setSearchQuery}
              value={searchQuery}
              style={styles.searchbar}
              iconColor="#006400"
            />
          </Card.Content>
        </Card>

        {/* Listing Type */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Tipo de Negócio</Text>
            <SegmentedButtons
              value={listingType}
              onValueChange={setListingType}
              buttons={[
                {
                  value: 'rent',
                  label: 'Arrendamento',
                  icon: 'key',
                },
                {
                  value: 'sale',
                  label: 'Venda',
                  icon: 'home-export-outline',
                },
              ]}
            />
          </Card.Content>
        </Card>

        {/* Location */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Localização</Text>
            <Text style={styles.label}>Província:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
              {PROVINCES.map((province) => (
                <Chip
                  key={province}
                  selected={selectedProvince === province}
                  onPress={() => setSelectedProvince(selectedProvince === province ? '' : province)}
                  style={styles.chip}
                  mode={selectedProvince === province ? 'flat' : 'outlined'}
                >
                  {province}
                </Chip>
              ))}
            </ScrollView>
          </Card.Content>
        </Card>

        {/* Property Type */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Tipo de Imóvel</Text>
            <View style={styles.chipContainer}>
              {PROPERTY_TYPES.map((type) => (
                <Chip
                  key={type.key}
                  selected={selectedPropertyTypes.includes(type.key)}
                  onPress={() => togglePropertyType(type.key)}
                  style={styles.chip}
                  icon={type.icon as any}
                  mode={selectedPropertyTypes.includes(type.key) ? 'flat' : 'outlined'}
                >
                  {type.label}
                </Chip>
              ))}
            </View>
          </Card.Content>
        </Card>

        {/* Price Range */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Faixa de Preço (MZN)</Text>
            <View style={styles.priceRow}>
              <TextInput
                label="Preço Mínimo"
                value={priceRange.min}
                onChangeText={(text) => setPriceRange({ ...priceRange, min: text })}
                mode="outlined"
                style={styles.priceInput}
                keyboardType="numeric"
                left={<TextInput.Icon icon="currency-mzn" />}
              />
              <TextInput
                label="Preço Máximo"
                value={priceRange.max}
                onChangeText={(text) => setPriceRange({ ...priceRange, max: text })}
                mode="outlined"
                style={styles.priceInput}
                keyboardType="numeric"
                left={<TextInput.Icon icon="currency-mzn" />}
              />
            </View>
          </Card.Content>
        </Card>

        {/* Features */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Características</Text>
            <View style={styles.featureRow}>
              <TextInput
                label="Quartos"
                value={bedrooms}
                onChangeText={setBedrooms}
                mode="outlined"
                style={styles.featureInput}
                keyboardType="numeric"
                left={<TextInput.Icon icon="bed" />}
              />
              <TextInput
                label="Banheiros"
                value={bathrooms}
                onChangeText={setBathrooms}
                mode="outlined"
                style={styles.featureInput}
                keyboardType="numeric"
                left={<TextInput.Icon icon="shower" />}
              />
            </View>
          </Card.Content>
        </Card>

        {/* Condition */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Estado do Imóvel</Text>
            <View style={styles.chipContainer}>
              {CONDITIONS.map((condition) => (
                <Chip
                  key={condition.key}
                  selected={selectedConditions.includes(condition.key)}
                  onPress={() => toggleCondition(condition.key)}
                  style={styles.chip}
                  mode={selectedConditions.includes(condition.key) ? 'flat' : 'outlined'}
                >
                  {condition.label}
                </Chip>
              ))}
            </View>
          </Card.Content>
        </Card>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <Button
            mode="contained"
            onPress={handleSearch}
            style={styles.searchButton}
            labelStyle={styles.searchButtonText}
            icon="magnify"
          >
            Pesquisar
          </Button>
          
          <Button
            mode="outlined"
            onPress={clearFilters}
            style={styles.clearButton}
            labelStyle={styles.clearButtonText}
            icon="filter-remove"
          >
            Limpar Filtros
          </Button>
        </View>

        {/* AI Search Suggestion */}
        <Card style={[styles.card, styles.aiCard]}>
          <Card.Content>
            <View style={styles.aiHeader}>
              <MaterialCommunityIcons name="robot" size={24} color="#006400" />
              <Text style={styles.aiTitle}>Pesquisa Inteligente</Text>
            </View>
            <Text style={styles.aiDescription}>
              Use nossa IA para encontrar imóveis personalizados para você. 
              Descreva o que procura em linguagem natural.
            </Text>
            <Button
              mode="outlined"
              onPress={() => Alert.alert('IA', 'Funcionalidade de IA será implementada na próxima fase')}
              style={styles.aiButton}
              labelStyle={styles.aiButtonText}
              icon="robot"
            >
              Pesquisar com IA
            </Button>
          </Card.Content>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  searchbar: {
    backgroundColor: '#F5F5F5',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  horizontalScroll: {
    paddingVertical: 4,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    gap: 12,
  },
  priceInput: {
    flex: 1,
  },
  featureRow: {
    flexDirection: 'row',
    gap: 12,
  },
  featureInput: {
    flex: 1,
  },
  buttonContainer: {
    marginVertical: 16,
  },
  searchButton: {
    backgroundColor: '#006400',
    paddingVertical: 8,
    borderRadius: 25,
    marginBottom: 12,
  },
  searchButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  clearButton: {
    borderColor: '#666666',
    borderRadius: 25,
    paddingVertical: 8,
  },
  clearButtonText: {
    color: '#666666',
    fontSize: 14,
  },
  aiCard: {
    backgroundColor: '#F0F8F0',
    borderColor: '#006400',
    borderWidth: 1,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#006400',
    marginLeft: 8,
  },
  aiDescription: {
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
    marginBottom: 16,
  },
  aiButton: {
    borderColor: '#006400',
    borderRadius: 20,
  },
  aiButtonText: {
    color: '#006400',
    fontSize: 14,
  },
});