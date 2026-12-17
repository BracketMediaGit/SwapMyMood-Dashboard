<template>
  <div class="components-container">
    <el-row>
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
        <el-form>
          <el-form-item>
            <el-input v-model="prepopulated" :placeholder="[[placeholder]]" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="createPrepopulated">Add {{ name }}</el-button>
          </el-form-item>
        </el-form>
      </el-col>
    </el-row>
    <el-alert type="info" :closable="false" show-icon class="edit-content-help">
      <p>Only the list on the <strong>right</strong> is shown in the app. New items are added to the list on the left.</p>
      <p>To show an item in the app, <strong>drag it to the right list</strong> (or click it). To hide it, click its trash icon on the right: it goes back to the left list.</p>
      <p>Changes are not saved until you click <strong>UPDATE</strong> at the bottom. The trash icon on the left list deletes the item permanently.</p>
    </el-alert>
    <div class="editor-container">
      <dnd-list
        :list1="list1"
        :list2="list2"
        :list1-title="list1Title"
        :list2-title="list2Title"
        list1-hint="Shown in the app"
        list2-hint="Not shown in the app. Drag or click an item to move it to the right"
        v-on="$listeners"
      />
    </div>
    <div>
      <el-button type="primary" @click="updateTemplate">UPDATE</el-button>
      <span class="edit-content-save-hint">Saves the list on the right. Users see the changes the next time they open the app.</span>
    </div>
  </div>
</template>

<script>
import DndList from '@/components/DndList'

export default {
  name: 'EditContent',
  components: { DndList },
  props: {
    name: { type: String, default: '' },
    list1Title: { type: String, default: '' },
    list2Title: { type: String, default: '' },
    list1: { type: Array, default: () => [] },
    list2: { type: Array, default: () => [] },
    placeholder: { type: String, default: '' }
  },
  data () {
    return {
      prepopulated: ''
    }
  },
  methods: {
    createPrepopulated () {
      this.$emit('createPrepopulated', this.prepopulated)
      this.prepopulated = ''
    },
    updateTemplate () {
      this.$emit('updateTemplate')
    }
  }
}
</script>

<style lang="scss" scoped>
.edit-content-help {
  margin-bottom: 20px;
  p {
    margin: 2px 0;
    font-size: 13px;
    line-height: 1.5;
    color: #303133;
  }
}
.edit-content-save-hint {
  margin-left: 12px;
  font-size: 13px;
  color: #606266;
}
</style>
