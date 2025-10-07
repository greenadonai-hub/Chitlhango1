import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import {
  Card,
  Button,
  Avatar,
  List,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuth } from '../context/AuthContext';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const navigation = useNavigation<any>();

  const getUserTypeDisplay = () => {
    switch (user?.user_type) {
      case 'property_owner':
        return 'Proprietário de Imóveis';
      case 'intermediary':
        return 'Intermediário/Corretor';
      case 'client':
        return 'Cliente/Arrendatário';
      default:
        return 'Usuário';
    }
  };

  const getStatusColor = () => {
    if (!user?.contract_signed) return '#FF9800';
    if (user?.is_verified) return '#4CAF50';
    return '#FF9800';
  };

  const getStatusText = () => {
    if (!user?.contract_signed) return 'Contrato Pendente';
    if (user?.is_verified) return 'Verificado';
    return 'Aguardando Verificação';
  };

  const handleLogout = () => {
    Alert.alert(
      'Sair',
      'Tem certeza que deseja sair da sua conta?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sair',
          onPress: logout,
          style: 'destructive',
        },
      ]
    );
  };

  const handleContractView = () => {
    if (user?.contract_id) {
      navigation.navigate('Contract');
    } else {
      Alert.alert('Erro', 'Contrato não encontrado');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        {/* Profile Header */}
        <Card style={styles.profileCard}>
          <Card.Content style={styles.profileContent}>
            <Avatar.Text
              size={80}
              label={user?.name?.substring(0, 2).toUpperCase() || 'UN'}
              style={styles.avatar}
            />
            
            <View style={styles.profileInfo}>
              <Text style={styles.userName}>{user?.name}</Text>
              <Text style={styles.userType}>{getUserTypeDisplay()}</Text>
              
              <View style={styles.statusContainer}>
                <View style={[styles.statusDot, { backgroundColor: getStatusColor() }]} />
                <Text style={[styles.statusText, { color: getStatusColor() }]}>
                  {getStatusText()}
                </Text>
              </View>

              {user?.is_gold_intermediary && (
                <View style={styles.goldBadge}>
                  <MaterialCommunityIcons name="star" size={16} color="#FFD700" />
                  <Text style={styles.goldText}>Intermediário Gold</Text>
                </View>
              )}
            </View>
          </Card.Content>
        </Card>

        {/* User Information */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Informações Pessoais</Text>
            
            <List.Item
              title="Telefone"
              description={user?.phone || 'Não informado'}
              left={(props) => <List.Icon {...props} icon="phone" />}
            />
            
            <List.Item
              title="Email"
              description={user?.email || 'Não informado'}
              left={(props) => <List.Icon {...props} icon="email" />}
            />
            
            <List.Item
              title="Localização"
              description={user?.city && user?.province ? `${user.city}, ${user.province}` : 'Não informado'}
              left={(props) => <List.Icon {...props} icon="map-marker" />}
            />
            
            <List.Item
              title="Idioma"
              description={user?.preferred_language || 'Português'}
              left={(props) => <List.Icon {...props} icon="translate" />}
            />
          </Card.Content>
        </Card>

        {/* Contract Information */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Contrato Digital</Text>
            
            <List.Item
              title="Status do Contrato"
              description={user?.contract_signed ? 'Assinado' : 'Pendente'}
              left={(props) => <List.Icon {...props} icon="file-document" />}
              right={(props) => 
                <MaterialCommunityIcons 
                  {...props} 
                  name={user?.contract_signed ? "check-circle" : "clock-outline"} 
                  size={24} 
                  color={user?.contract_signed ? "#4CAF50" : "#FF9800"} 
                />
              }
              onPress={handleContractView}
            />

            {user?.contract_id && (
              <List.Item
                title="Referência do Contrato"
                description={user.contract_id.substring(0, 16) + '...'}
                left={(props) => <List.Icon {...props} icon="identifier" />}
              />
            )}
          </Card.Content>
        </Card>

        {/* Account Actions */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Ações da Conta</Text>
            
            <List.Item
              title="Editar Perfil"
              description="Atualize suas informações pessoais"
              left={(props) => <List.Icon {...props} icon="account-edit" />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => Alert.alert('Em breve', 'Funcionalidade em desenvolvimento')}
            />
            
            <List.Item
              title="Configurações"
              description="Privacidade, notificações e preferências"
              left={(props) => <List.Icon {...props} icon="cog" />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => Alert.alert('Em breve', 'Funcionalidade em desenvolvimento')}
            />
            
            <List.Item
              title="Ajuda e Suporte"
              description="Central de ajuda e contato"
              left={(props) => <List.Icon {...props} icon="help-circle" />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => Alert.alert('Suporte', 'Entre em contato: suporte@greenproperty.mz')}
            />

            {user?.user_type === 'intermediary' && !user?.is_gold_intermediary && (
              <List.Item
                title="Upgrade para Gold"
                description="1000 MT/mês - Sem divisão de comissão"
                left={(props) => <List.Icon {...props} icon="star-outline" />}
                right={(props) => <List.Icon {...props} icon="chevron-right" />}
                onPress={() => Alert.alert('Gold', 'Funcionalidade de pagamento será implementada na próxima fase')}
              />
            )}
          </Card.Content>
        </Card>

        {/* App Information */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Sobre o App</Text>
            
            <List.Item
              title="Versão"
              description="1.0.0"
              left={(props) => <List.Icon {...props} icon="information" />}
            />
            
            <List.Item
              title="Desenvolvido por"
              description="Green Property Mozambique"
              left={(props) => <List.Icon {...props} icon="domain" />}
            />
            
            <List.Item
              title="Termos e Condições"
              description="Leia nossos termos de uso"
              left={(props) => <List.Icon {...props} icon="file-document-outline" />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => Alert.alert('Termos', 'Termos e condições do Chitlhango')}
            />
          </Card.Content>
        </Card>

        {/* Logout Button */}
        <Button
          mode="outlined"
          onPress={handleLogout}
          style={styles.logoutButton}
          labelStyle={styles.logoutButtonText}
          icon="logout"
        >
          Sair da Conta
        </Button>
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
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    elevation: 3,
  },
  profileContent: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  avatar: {
    backgroundColor: '#006400',
    marginBottom: 16,
  },
  profileInfo: {
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  userType: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  goldBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8DC',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  goldText: {
    fontSize: 12,
    color: '#B8860B',
    marginLeft: 4,
    fontWeight: '600',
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
    marginBottom: 8,
  },
  logoutButton: {
    borderColor: '#D32F2F',
    borderRadius: 25,
    paddingVertical: 8,
    marginTop: 16,
    marginBottom: 32,
  },
  logoutButtonText: {
    color: '#D32F2F',
    fontSize: 16,
  },
});