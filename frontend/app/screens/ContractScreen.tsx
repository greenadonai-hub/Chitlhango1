import React, { useState, useEffect } from 'react';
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
  ActivityIndicator,
  Checkbox,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

interface ContractTerms {
  title: string;
  clauses: string[];
  obligations?: string[];
  penalties?: string[];
  commission_structure?: {
    description: string;
    rates: string[];
  };
  [key: string]: any;
}

interface Contract {
  id: string;
  user_id: string;
  user_type: string;
  contract_type: string;
  terms: ContractTerms;
  signed: boolean;
  signed_at: string | null;
  reference_number: string;
  created_at: string;
}

export default function ContractScreen() {
  const { user, refreshUser } = useAuth();
  const navigation = useNavigation<any>();
  
  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    if (user?.contract_id) {
      loadContract();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadContract = async () => {
    if (!user?.id) return;

    try {
      const response = await axios.get(`/contracts/${user.id}`);
      setContract(response.data);
    } catch (error) {
      console.error('Error loading contract:', error);
      Alert.alert('Erro', 'Não foi possível carregar o contrato');
    } finally {
      setLoading(false);
    }
  };

  const signContract = async () => {
    if (!contract || !user || !agreed) return;

    setSigning(true);
    try {
      const formData = new FormData();
      formData.append('user_id', user.id);

      const response = await axios.post(`/contracts/${contract.id}/sign`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.status === 200) {
        Alert.alert(
          'Sucesso!',
          `Contrato assinado com sucesso. Número de referência: ${contract.reference_number}`,
          [
            {
              text: 'OK',
              onPress: () => {
                refreshUser();
                navigation.goBack();
              },
            },
          ]
        );
      }
    } catch (error: any) {
      Alert.alert('Erro', error.response?.data?.detail || 'Erro ao assinar contrato');
    } finally {
      setSigning(false);
    }
  };

  const getUserTypeTitle = () => {
    switch (user?.user_type) {
      case 'property_owner':
        return 'Contrato - Proprietário de Imóveis';
      case 'intermediary':
        return 'Contrato - Intermediário/Corretor';
      case 'client':
        return 'Contrato - Cliente/Arrendatário';
      default:
        return 'Contrato Digital';
    }
  };

  const renderContractContent = () => {
    if (!contract) return null;

    const { terms } = contract;

    return (
      <View>
        <Text style={styles.contractTitle}>
          {terms.title || getUserTypeTitle()}
        </Text>

        <View style={styles.referenceContainer}>
          <MaterialCommunityIcons name="identifier" size={16} color="#006400" />
          <Text style={styles.referenceText}>
            Referência: {contract.reference_number}
          </Text>
        </View>

        <Divider style={styles.divider} />

        {/* Contract Clauses */}
        {terms.clauses && terms.clauses.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cláusulas Contratuais</Text>
            {terms.clauses.map((clause, index) => (
              <View key={index} style={styles.listItem}>
                <Text style={styles.listNumber}>{index + 1}.</Text>
                <Text style={styles.listText}>{clause}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Commission Structure */}
        {terms.commission_structure && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Estrutura de Comissões</Text>
            <Text style={styles.text}>{terms.commission_structure.description}</Text>
            {terms.commission_structure.rates && (
              <View style={styles.subSection}>
                {terms.commission_structure.rates.map((rate, index) => (
                  <View key={index} style={styles.listItem}>
                    <Text style={styles.listBullet}>•</Text>
                    <Text style={styles.listText}>{rate}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Obligations */}
        {terms.obligations && terms.obligations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Obrigações</Text>
            {terms.obligations.map((obligation, index) => (
              <View key={index} style={styles.listItem}>
                <Text style={styles.listBullet}>•</Text>
                <Text style={styles.listText}>{obligation}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Penalties */}
        {terms.penalties && terms.penalties.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Penalidades</Text>
            {terms.penalties.map((penalty, index) => (
              <View key={index} style={styles.listItem}>
                <Text style={styles.listBullet}>•</Text>
                <Text style={styles.listText}>{penalty}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Default Terms based on user type */}
        {user?.user_type === 'property_owner' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Termos Específicos - Proprietário</Text>
            <View style={styles.listItem}>
              <Text style={styles.listBullet}>•</Text>
              <Text style={styles.listText}>
                Comissão de 5% sobre vendas em Maputo Cidade, 10% nas demais províncias
              </Text>
            </View>
            <View style={styles.listItem}>
              <Text style={styles.listBullet}>•</Text>
              <Text style={styles.listText}>
                Pagamento de renda mensal à Green Property para arrendamentos
              </Text>
            </View>
            <View style={styles.listItem}>
              <Text style={styles.listBullet}>•</Text>
              <Text style={styles.listText}>
                Verificação obrigatória de documento de identificação
              </Text>
            </View>
          </View>
        )}

        {user?.user_type === 'intermediary' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Termos Específicos - Intermediário</Text>
            <View style={styles.listItem}>
              <Text style={styles.listBullet}>•</Text>
              <Text style={styles.listText}>
                Divisão de comissão: 60% Intermediário / 40% Green Property
              </Text>
            </View>
            <View style={styles.listItem}>
              <Text style={styles.listBullet}>•</Text>
              <Text style={styles.listText}>
                Opção Gold: 1000 MT/mês para uso total sem divisão de comissão
              </Text>
            </View>
            <View style={styles.listItem}>
              <Text style={styles.listBullet}>•</Text>
              <Text style={styles.listText}>
                Conduta profissional e atendimento de qualidade obrigatórios
              </Text>
            </View>
          </View>
        )}

        {user?.user_type === 'client' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Termos Específicos - Cliente</Text>
            <View style={styles.listItem}>
              <Text style={styles.listBullet}>•</Text>
              <Text style={styles.listText}>
                Cancelamento de visitas com pelo menos 1 hora de antecedência
              </Text>
            </View>
            <View style={styles.listItem}>
              <Text style={styles.listBullet}>•</Text>
              <Text style={styles.listText}>
                Penalização por falsas marcações ou não comparecimento
              </Text>
            </View>
            <View style={styles.listItem}>
              <Text style={styles.listBullet}>•</Text>
              <Text style={styles.listText}>
                Responsabilidade por informações verídicas no perfil
              </Text>
            </View>
          </View>
        )}

        <Divider style={styles.divider} />

        {/* Legal Footer */}
        <View style={styles.section}>
          <Text style={styles.legalText}>
            Este contrato é regido pelas leis da República de Moçambique. 
            Ao assinar, você concorda com todos os termos e condições aqui estabelecidos.
          </Text>
          
          <Text style={styles.dateText}>
            Data de criação: {new Date(contract.created_at).toLocaleDateString('pt-MZ')}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#006400" />
          <Text style={styles.loadingText}>Carregando contrato...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!contract) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="file-document-alert" size={60} color="#ccc" />
          <Text style={styles.errorTitle}>Contrato não encontrado</Text>
          <Text style={styles.errorText}>
            Não foi possível localizar seu contrato digital.
          </Text>
          <Button
            mode="contained"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            Voltar
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Card.Content>
            {renderContractContent()}

            {!contract.signed && (
              <View style={styles.signSection}>
                <View style={styles.agreementContainer}>
                  <Checkbox
                    status={agreed ? 'checked' : 'unchecked'}
                    onPress={() => setAgreed(!agreed)}
                  />
                  <Text style={styles.agreementText}>
                    Li e concordo com todos os termos e condições deste contrato digital.
                  </Text>
                </View>

                <Button
                  mode="contained"
                  onPress={signContract}
                  style={[styles.signButton, { opacity: agreed ? 1 : 0.5 }]}
                  labelStyle={styles.signButtonText}
                  disabled={!agreed || signing}
                  icon="pen"
                >
                  {signing ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    'Assinar Contrato Digitalmente'
                  )}
                </Button>
              </View>
            )}

            {contract.signed && (
              <View style={styles.signedSection}>
                <View style={styles.signedHeader}>
                  <MaterialCommunityIcons name="check-circle" size={32} color="#4CAF50" />
                  <Text style={styles.signedTitle}>Contrato Assinado</Text>
                </View>
                
                <Text style={styles.signedText}>
                  Este contrato foi assinado digitalmente em{' '}
                  {contract.signed_at ? new Date(contract.signed_at).toLocaleString('pt-MZ') : 'data não disponível'}.
                </Text>
                
                <Text style={styles.referenceText}>
                  Referência: {contract.reference_number}
                </Text>
              </View>
            )}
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666666',
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#006400',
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
    elevation: 3,
  },
  contractTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#006400',
    textAlign: 'center',
    marginBottom: 8,
  },
  referenceContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  referenceText: {
    fontSize: 14,
    color: '#006400',
    marginLeft: 8,
    fontWeight: '600',
  },
  divider: {
    marginVertical: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  subSection: {
    marginTop: 8,
    marginLeft: 12,
  },
  text: {
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
    marginBottom: 8,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingLeft: 8,
  },
  listNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#006400',
    marginRight: 8,
    minWidth: 20,
  },
  listBullet: {
    fontSize: 16,
    color: '#006400',
    marginRight: 8,
    minWidth: 12,
  },
  listText: {
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
    flex: 1,
  },
  legalText: {
    fontSize: 12,
    color: '#666666',
    fontStyle: 'italic',
    lineHeight: 18,
    marginBottom: 8,
  },
  dateText: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'right',
  },
  signSection: {
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  agreementContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  agreementText: {
    flex: 1,
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
    marginLeft: 8,
    marginTop: 4,
  },
  signButton: {
    backgroundColor: '#006400',
    paddingVertical: 12,
    borderRadius: 25,
  },
  signButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  signedSection: {
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#4CAF50',
    backgroundColor: '#F1F8E9',
    padding: 16,
    borderRadius: 8,
  },
  signedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  signedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginLeft: 12,
  },
  signedText: {
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
    marginBottom: 8,
  },
});