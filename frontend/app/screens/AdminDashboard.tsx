import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
  Alert,
} from 'react-native';
import {
  Card,
  Button,
  Chip,
  ActivityIndicator,
  DataTable,
  SegmentedButtons,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LineChart, PieChart } from 'react-native-gifted-charts';
import axios from 'axios';

const { width } = Dimensions.get('window');

interface AdminStats {
  total_users: number;
  total_properties: number;
  total_contracts_signed: number;
  gold_intermediaries: number;
  revenue_this_month: number;
  popular_provinces: Array<{ province: string; count: number }>;
  recent_activities: Array<{ type: string; count: number }>;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsResponse, usersResponse, propertiesResponse] = await Promise.all([
        axios.get('/admin/stats'),
        axios.get('/admin/users?limit=10'),
        axios.get('/admin/properties?limit=10&is_verified=false'),
      ]);
      
      setStats(statsResponse.data);
      setUsers(usersResponse.data);
      setProperties(propertiesResponse.data);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      Alert.alert('Erro', 'Não foi possível carregar dados do painel');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const verifyProperty = async (propertyId: string, verified: boolean) => {
    try {
      await axios.put(`/admin/properties/${propertyId}/verify?verified=${verified}`);
      Alert.alert('Sucesso', `Propriedade ${verified ? 'verificada' : 'rejeitada'} com sucesso`);
      loadDashboardData();
    } catch (error) {
      console.error('Error verifying property:', error);
      Alert.alert('Erro', 'Não foi possível atualizar o status da propriedade');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-MZ', {
      style: 'currency',
      currency: 'MZN',
    }).format(amount);
  };

  const renderOverview = () => (
    <ScrollView>
      {/* Key Metrics */}
      <View style={styles.metricsContainer}>
        <Card style={styles.metricCard}>
          <Card.Content style={styles.metricContent}>
            <MaterialCommunityIcons name="account-group" size={32} color="#006400" />
            <Text style={styles.metricNumber}>{stats?.total_users || 0}</Text>
            <Text style={styles.metricLabel}>Usuários</Text>
          </Card.Content>
        </Card>
        
        <Card style={styles.metricCard}>
          <Card.Content style={styles.metricContent}>
            <MaterialCommunityIcons name="home-group" size={32} color="#FF9800" />
            <Text style={styles.metricNumber}>{stats?.total_properties || 0}</Text>
            <Text style={styles.metricLabel}>Propriedades</Text>
          </Card.Content>
        </Card>
        
        <Card style={styles.metricCard}>
          <Card.Content style={styles.metricContent}>
            <MaterialCommunityIcons name="file-document-check" size={32} color="#4CAF50" />
            <Text style={styles.metricNumber}>{stats?.total_contracts_signed || 0}</Text>
            <Text style={styles.metricLabel}>Contratos</Text>
          </Card.Content>
        </Card>
        
        <Card style={styles.metricCard}>
          <Card.Content style={styles.metricContent}>
            <MaterialCommunityIcons name="star" size={32} color="#FFD700" />
            <Text style={styles.metricNumber}>{stats?.gold_intermediaries || 0}</Text>
            <Text style={styles.metricLabel}>Gold</Text>
          </Card.Content>
        </Card>
      </View>

      {/* Revenue */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.cardTitle}>Receita Este Mês</Text>
          <Text style={styles.revenueText}>
            {formatCurrency(stats?.revenue_this_month || 0)}
          </Text>
        </Card.Content>
      </Card>

      {/* Popular Provinces Chart */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.cardTitle}>Províncias Populares</Text>
          {stats?.popular_provinces && stats.popular_provinces.length > 0 ? (
            <View style={styles.chartContainer}>
              {stats.popular_provinces.map((province, index) => (
                <View key={province.province} style={styles.provinceItem}>
                  <Text style={styles.provinceName}>{province.province}</Text>
                  <View style={styles.provinceBar}>
                    <View 
                      style={[
                        styles.provinceBarFill,
                        { 
                          width: `${(province.count / stats.popular_provinces[0].count) * 100}%`,
                          backgroundColor: index === 0 ? '#006400' : '#4CAF50'
                        }
                      ]} 
                    />
                  </View>
                  <Text style={styles.provinceCount}>{province.count}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.noDataText}>Nenhum dado disponível</Text>
          )}
        </Card.Content>
      </Card>

      {/* Recent Activities */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.cardTitle}>Atividades Recentes</Text>
          {stats?.recent_activities.map((activity, index) => (
            <View key={activity.type} style={styles.activityItem}>
              <MaterialCommunityIcons 
                name={
                  activity.type === 'user_registration' ? 'account-plus' :
                  activity.type === 'property_listings' ? 'home-plus' :
                  'file-document-check'
                } 
                size={20} 
                color="#006400" 
              />
              <Text style={styles.activityText}>
                {activity.type === 'user_registration' ? 'Novos usuários' :
                 activity.type === 'property_listings' ? 'Novas propriedades' :
                 'Contratos assinados'}: {activity.count}
              </Text>
            </View>
          ))}
        </Card.Content>
      </Card>
    </ScrollView>
  );

  const renderUsers = () => (
    <ScrollView>
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.cardTitle}>Usuários Recentes</Text>
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Nome</DataTable.Title>
              <DataTable.Title>Tipo</DataTable.Title>
              <DataTable.Title>Status</DataTable.Title>
            </DataTable.Header>
            
            {users.map((user) => (
              <DataTable.Row key={user.id}>
                <DataTable.Cell>{user.name}</DataTable.Cell>
                <DataTable.Cell>
                  <Chip 
                    mode="outlined" 
                    compact
                    textStyle={styles.chipText}
                  >
                    {user.user_type === 'property_owner' ? 'Proprietário' :
                     user.user_type === 'intermediary' ? 'Intermediário' : 'Cliente'}
                  </Chip>
                </DataTable.Cell>
                <DataTable.Cell>
                  <MaterialCommunityIcons
                    name={user.is_verified ? "check-circle" : user.contract_signed ? "clock" : "alert-circle"}
                    size={20}
                    color={user.is_verified ? "#4CAF50" : user.contract_signed ? "#FF9800" : "#F44336"}
                  />
                </DataTable.Cell>
              </DataTable.Row>
            ))}
          </DataTable>
        </Card.Content>
      </Card>
    </ScrollView>
  );

  const renderProperties = () => (
    <ScrollView>
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.cardTitle}>Propriedades Aguardando Verificação</Text>
          {properties.length > 0 ? (
            properties.map((property) => (
              <View key={property.id} style={styles.propertyItem}>
                <View style={styles.propertyInfo}>
                  <Text style={styles.propertyTitle}>{property.title}</Text>
                  <Text style={styles.propertyLocation}>
                    {property.district}, {property.province}
                  </Text>
                  <Text style={styles.propertyPrice}>
                    {formatCurrency(property.price)}
                  </Text>
                </View>
                <View style={styles.propertyActions}>
                  <Button
                    mode="contained"
                    onPress={() => verifyProperty(property.id, true)}
                    style={styles.approveButton}
                    compact
                  >
                    Aprovar
                  </Button>
                  <Button
                    mode="outlined"
                    onPress={() => verifyProperty(property.id, false)}
                    style={styles.rejectButton}
                    compact
                  >
                    Rejeitar
                  </Button>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.noDataText}>Nenhuma propriedade aguardando verificação</Text>
          )}
        </Card.Content>
      </Card>
    </ScrollView>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#006400" />
          <Text style={styles.loadingText}>Carregando painel administrativo...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="view-dashboard" size={32} color="#006400" />
        <Text style={styles.headerTitle}>Painel Administrativo</Text>
        <Text style={styles.headerSubtitle}>Green Property Mozambique</Text>
      </View>

      <SegmentedButtons
        value={activeTab}
        onValueChange={setActiveTab}
        buttons={[
          {
            value: 'overview',
            label: 'Visão Geral',
            icon: 'chart-line',
          },
          {
            value: 'users',
            label: 'Usuários',
            icon: 'account-group',
          },
          {
            value: 'properties',
            label: 'Propriedades',
            icon: 'home-group',
          },
        ]}
        style={styles.tabs}
      />

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'users' && renderUsers()}
        {activeTab === 'properties' && renderProperties()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666666',
  },
  header: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#006400',
    marginTop: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666666',
    marginTop: 4,
  },
  tabs: {
    margin: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  metricsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  metricCard: {
    width: (width - 48) / 2,
    marginBottom: 12,
  },
  metricContent: {
    alignItems: 'center',
  },
  metricNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginTop: 8,
  },
  metricLabel: {
    fontSize: 12,
    color: '#666666',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
  },
  revenueText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#006400',
    textAlign: 'center',
  },
  chartContainer: {
    marginTop: 12,
  },
  provinceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  provinceName: {
    width: 100,
    fontSize: 12,
    color: '#666666',
  },
  provinceBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    marginHorizontal: 8,
  },
  provinceBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  provinceCount: {
    width: 30,
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'right',
  },
  noDataText: {
    textAlign: 'center',
    color: '#666666',
    fontStyle: 'italic',
    paddingVertical: 20,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  activityText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#333333',
  },
  chipText: {
    fontSize: 10,
  },
  propertyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  propertyInfo: {
    flex: 1,
  },
  propertyTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
  },
  propertyLocation: {
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
  },
  propertyPrice: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#006400',
    marginTop: 2,
  },
  propertyActions: {
    flexDirection: 'row',
    gap: 8,
  },
  approveButton: {
    backgroundColor: '#4CAF50',
  },
  rejectButton: {
    borderColor: '#F44336',
  },
});