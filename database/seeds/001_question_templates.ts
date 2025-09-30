import type { Knex } from 'knex';

export async function seed(knex: Knex): Promise<void> {
  // Deletes ALL existing entries
  await knex('question_templates').del();

  // Inserts seed entries based on Manny's framework
  await knex('question_templates').insert([
    // What questions
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'what',
      question: '這間公司到底在做什麼產品或服務？',
      description: '深入了解公司的核心產品或服務內容，包括主要功能、特色和價值主張',
      order_index: 1,
      is_active: true
    },
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'what',
      question: '它面對的目標市場是什麼？',
      description: '分析公司的目標客戶群體、市場定位和服務對象',
      order_index: 2,
      is_active: true
    },
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'what',
      question: '它所處的產業是什麼？',
      description: '確定公司所在的產業分類、市場環境和競爭格局',
      order_index: 3,
      is_active: true
    },

    // Why questions
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'why',
      question: '為什麼這個產品或服務有發展潛力或「搞頭」？',
      description: '評估產品的市場機會、成長潛力和商業價值',
      order_index: 1,
      is_active: true
    },
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'why',
      question: '為什麼市場正在成長？有什麼動力驅動成長？',
      description: '分析市場成長的驅動因素、趨勢和機會',
      order_index: 2,
      is_active: true
    },
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'why',
      question: '這個服務或產品要怎麼賺錢？',
      description: '了解公司的商業模式、收入來源和獲利方式',
      order_index: 3,
      is_active: true
    },

    // How questions
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'how',
      question: '他們是如何成長的？包含一開始如何選擇市場、如何進入？',
      description: '研究公司的成長歷程、市場進入策略和發展軌跡',
      order_index: 1,
      is_active: true
    },
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'how',
      question: '中間有沒有轉型(pivot)過？',
      description: '分析公司是否經歷過商業模式或產品方向的重大轉型',
      order_index: 2,
      is_active: true
    },
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'how',
      question: '有沒有使用哪些不同的市場成長策略或手段？',
      description: '探討公司採用的具體成長策略、行銷手法和擴張方式',
      order_index: 3,
      is_active: true
    },

    // Who questions
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'who',
      question: '創辦人或現任經營者是誰？',
      description: '了解公司創辦人和核心管理團隊的背景',
      order_index: 1,
      is_active: true
    },
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'who',
      question: '創辦人的成長經歷或過去經驗，如何讓他看到市場機會並投入？',
      description: '分析創辦人的專業背景、經歷如何影響其創業視野和決策',
      order_index: 2,
      is_active: true
    },

    // Additional questions based on core problem consciousness
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'what',
      question: '這個產品或服務解決了什麼問題？',
      description: '深入了解產品解決的核心痛點和市場需求',
      order_index: 4,
      is_active: true
    },
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'why',
      question: '與競爭對手相比，這家公司的優勢在哪裡？',
      description: '分析公司在競爭環境中的獨特優勢和差異化策略',
      order_index: 4,
      is_active: true
    },
    {
      id: knex.raw('gen_random_uuid()'),
      category: 'how',
      question: '他們如何與競爭對手競爭或合作？',
      description: '了解公司的競爭策略、合作關係和生態系統定位',
      order_index: 4,
      is_active: true
    }
  ]);
}