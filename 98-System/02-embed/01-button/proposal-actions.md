`BUTTON[proposal-promote-to-knowledge, proposal-keep-as-idea, proposal-discard]`

```meta-bind-button
id: proposal-promote-to-knowledge
label: Knowledgeに昇格
icon: brain
style: primary
class: oc-action
hidden: true
action:
  type: command
  command: upiscium-core-review:promote-to-knowledge
```

```meta-bind-button
id: proposal-keep-as-idea
label: Ideaとして保持
icon: lightbulb
style: default
class: oc-action
hidden: true
action:
  type: command
  command: upiscium-core-review:keep-proposal-as-idea
```

```meta-bind-button
id: proposal-discard
label: 破棄
icon: trash
style: destructive
class: oc-action
hidden: true
action:
  type: command
  command: upiscium-core-review:discard-proposal
```
