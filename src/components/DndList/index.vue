<template>
  <div class="dndList">
    <div :style="{width:width2}" class="dndList-list">
      <h3>{{ list2Title }}</h3>
      <p v-if="list2Hint" class="dndList-hint">{{ list2Hint }}</p>
      <draggable :list="list2" group="article" class="dragArea">
        <div v-for="element in list2" :key="element.id" class="list-complete-item">
          <div class="list-complete-item-handle2" @click="pushEle(element)">
            {{ element.name }}
          </div>
          <span class="list-complete-item-delete" @click="deleteElem(element)">
            <i style="color:#ff4949" class="el-icon-delete" />
          </span>
        </div>
      </draggable>
    </div>
    <div :style="{width:width1}" class="dndList-list">
      <h3>{{ list1Title }}</h3>
      <p v-if="list1Hint" class="dndList-hint">{{ list1Hint }}</p>
      <draggable :set-data="setData" :list="list1" group="article" class="dragArea">
        <div v-for="element in list1" :key="element.id" class="list-complete-item">
          <div class="list-complete-item-handle">
            {{ element.name }}
          </div>
          <span class="list-complete-item-delete" @click="deleteFromTemplate(element)">
            <i style="color:#ff4949" class="el-icon-delete" />
          </span>
        </div>
      </draggable>
    </div>
  </div>
</template>

<script>
import draggable from 'vuedraggable'

export default {
  name: 'DndList',
  components: { draggable },
  props: {
    list1: {
      type: Array,
      default () {
        return []
      }
    },
    list2: {
      type: Array,
      default () {
        return []
      }
    },
    list1Title: {
      type: String,
      default: 'list1'
    },
    list1Hint: { type: String, default: '' },
    list2Hint: { type: String, default: '' },
    list2Title: {
      type: String,
      default: 'list2'
    },
    width1: {
      type: String,
      default: '48%'
    },
    width2: {
      type: String,
      default: '48%'
    }
  },
  methods: {
    isNotInList1 (v) {
      return this.list1.every(k => v.id !== k.id)
    },
    isNotInList2 (v) {
      return this.list2.every(k => v.id !== k.id)
    },
    deleteFromTemplate (ele) {
      for (const item of this.list1) {
        if (item.id === ele.id) {
          const index = this.list1.indexOf(item)
          this.list1.splice(index, 1)
          break
        }
      }
      if (this.isNotInList2(ele)) {
        this.list2.unshift(ele)
      }
    },
    deleteElem (element) {
      const i = this.list2.indexOf(element)
      this.list2.splice(i, 1)
      this.$emit('delete', element.id)
    },
    pushEle (ele) {
      for (const item of this.list2) {
        if (item.id === ele.id) {
          const index = this.list2.indexOf(item)
          this.list2.splice(index, 1)
          break
        }
      }
      if (this.isNotInList1(ele)) {
        this.list1.push(ele)
      }
    },
    setData (dataTransfer) {
      // to avoid Firefox bug
      // Detail see : https://github.com/RubaXa/Sortable/issues/1012
      dataTransfer.setData('Text', '')
    }
  }
}
</script>

<style lang="scss" scoped>
.dndList {
  background: #fff;
  padding-bottom: 40px;
  &:after {
    content: "";
    display: table;
    clear: both;
  }
  .dndList-list {
    float: left;
    padding-bottom: 30px;
    &:first-of-type {
      margin-right: 2%;
    }
    .dndList-hint {
      margin: 4px 0 0;
      font-size: 13px;
      color: #606266;
    }
    .dragArea {
      margin-top: 15px;
      min-height: 50px;
      padding-bottom: 30px;
    }
  }
}

.list-complete-item {
  cursor: pointer;
  display: flex;
  align-items: center;
  font-size: 14px;
  padding: 5px 12px;
  margin-top: 4px;
  border: 1px solid #bfcbd9;
  transition: all 1s;
}

.list-complete-item-handle,
.list-complete-item-handle2 {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list-complete-item-delete {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding-left: 8px;
}

.list-complete-item.sortable-chosen {
  background: #4AB7BD;
}

.list-complete-item.sortable-ghost {
  background: #30B08F;
}

.list-complete-enter,
.list-complete-leave-active {
  opacity: 0;
}
</style>
