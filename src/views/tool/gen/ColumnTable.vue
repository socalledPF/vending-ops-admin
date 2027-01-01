<script setup lang="ts">
import { ref } from 'vue'
import { ElCheckbox, ElInput, ElOption, ElSelect, ElTable, ElTableColumn } from 'element-plus'
import type { FieldOption } from '@hotshoe/shared'
import { loadDictTypes, type GenColumn } from './api'

// 不用 `subTable` 字段：这里的行固定，不能增删，而它总会显示“添加一行”和删除列。
defineProps<{ columns: GenColumn[] }>()

const javaTypes = ['Long', 'String', 'Integer', 'Double', 'BigDecimal', 'Date', 'Boolean']
const queryTypes = [
  { label: '=', value: 'EQ' },
  { label: '≠', value: 'NE' },
  { label: '>', value: 'GT' },
  { label: '≥', value: 'GTE' },
  { label: '<', value: 'LT' },
  { label: '≤', value: 'LTE' },
  { label: '模糊', value: 'LIKE' },
  { label: '区间', value: 'BETWEEN' }
]
const htmlTypes = [
  { label: '文本框', value: 'input' },
  { label: '文本域', value: 'textarea' },
  { label: '下拉框', value: 'select' },
  { label: '单选框', value: 'radio' },
  { label: '复选框', value: 'checkbox' },
  { label: '日期控件', value: 'datetime' },
  { label: '图片上传', value: 'imageUpload' },
  { label: '文件上传', value: 'fileUpload' },
  { label: '富文本', value: 'editor' }
]
const flags = [
  { prop: 'isInsert', label: '插入' },
  { prop: 'isEdit', label: '编辑' },
  { prop: 'isList', label: '列表' },
  { prop: 'isQuery', label: '查询' },
  { prop: 'isRequired', label: '必填' }
] as const

const dictTypes = ref<FieldOption[]>([])
loadDictTypes().then(
  (types) => (dictTypes.value = types),
  () => undefined
)
</script>

<template>
  <ElTable :data="columns" row-key="columnId" size="small" border max-height="calc(100vh - 260px)">
    <ElTableColumn type="index" label="序号" width="56" align="center" />
    <ElTableColumn prop="columnName" label="字段" width="140" show-overflow-tooltip />
    <ElTableColumn label="描述" min-width="140">
      <template #default="{ row }">
        <ElInput v-model="row.columnComment" size="small" :aria-label="`${row.columnName} 描述`" />
      </template>
    </ElTableColumn>
    <ElTableColumn prop="columnType" label="类型" width="110" show-overflow-tooltip />
    <ElTableColumn label="Java 类型" width="120">
      <template #default="{ row }">
        <ElSelect v-model="row.javaType" size="small" :aria-label="`${row.columnName} Java 类型`">
          <ElOption v-for="type in javaTypes" :key="type" :label="type" :value="type" />
        </ElSelect>
      </template>
    </ElTableColumn>
    <ElTableColumn label="Java 属性" min-width="130">
      <template #default="{ row }">
        <ElInput v-model="row.javaField" size="small" :aria-label="`${row.columnName} Java 属性`" />
      </template>
    </ElTableColumn>
    <ElTableColumn
      v-for="flag in flags"
      :key="flag.prop"
      :label="flag.label"
      width="56"
      align="center"
    >
      <template #default="{ row }">
        <ElCheckbox
          v-model="row[flag.prop]"
          true-value="1"
          false-value="0"
          :aria-label="`${row.columnName} ${flag.label}`"
        />
      </template>
    </ElTableColumn>
    <ElTableColumn label="查询方式" width="100">
      <template #default="{ row }">
        <ElSelect v-model="row.queryType" size="small" :aria-label="`${row.columnName} 查询方式`">
          <ElOption v-for="item in queryTypes" :key="item.value" v-bind="item" />
        </ElSelect>
      </template>
    </ElTableColumn>
    <ElTableColumn label="控件" width="120">
      <template #default="{ row }">
        <ElSelect v-model="row.htmlType" size="small" :aria-label="`${row.columnName} 控件`">
          <ElOption v-for="item in htmlTypes" :key="item.value" v-bind="item" />
        </ElSelect>
      </template>
    </ElTableColumn>
    <ElTableColumn label="字典" min-width="160">
      <template #default="{ row }">
        <ElSelect
          v-model="row.dictType"
          size="small"
          clearable
          filterable
          :empty-values="[null, undefined, '']"
          value-on-clear=""
          placeholder="无"
          :aria-label="`${row.columnName} 字典`"
        >
          <ElOption
            v-for="item in dictTypes"
            :key="String(item.value)"
            :label="item.label"
            :value="item.value as string"
          />
        </ElSelect>
      </template>
    </ElTableColumn>
  </ElTable>
</template>
