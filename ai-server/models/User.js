const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const VALID_TLDS = new Set(
  (
    'com org net edu gov mil int info biz name pro aero coop museum asia jobs mobi tel travel cat post ' +
    'academy agency app art bio blog care center cloud club codes college company design dev digital eco ' +
    'email engineering finance fit fun global group health icu ink institute law legal life link live media ' +
    'network news one online page run school services shop site software solutions space store studio support ' +
    'systems team tech today top university vip wiki win work world xyz zone ' +
    'ac ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt ' +
    'bv bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg er es et ' +
    'eu fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il ' +
    'im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc ' +
    'md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa ' +
    'pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss ' +
    'st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug uk us uy uz va vc ve vg vi vn vu wf ' +
    'ws ye yt za zm zw'
  ).split(' ')
);

const isValidEmail = (email) => {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;

  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0 || atIndex !== trimmed.lastIndexOf('@')) return false;

  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);

  if (
    !local ||
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)
  ) {
    return false;
  }

  if (!domain || domain.length > 253) return false;
  const labels = domain.split('.');
  if (labels.length < 2) return false;

  for (const label of labels) {
    if (
      !label ||
      label.length > 63 ||
      label.startsWith('-') ||
      label.endsWith('-') ||
      !/^[a-zA-Z0-9-]+$/.test(label)
    ) {
      return false;
    }
  }

  const tld = labels[labels.length - 1].toLowerCase();
  return VALID_TLDS.has(tld);
};

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: {
    type: String,
    required: true,
    unique: true,
    validate: {
      validator: function (value) {
        // Allow existing unmodified legacy records during unrelated saves (e.g. leaveBalance updates)
        if (this && typeof this.isModified === 'function' && !this.isNew && !this.isModified('email')) {
          return true;
        }
        return isValidEmail(value);
      },
      message: 'Please enter a valid email address (e.g. jane@company.com).'
    }
  },
  password: { type: String, required: true },
  isGuest: { type: Boolean, default: false },
  leaveBalance: {
    sick: { type: Number, default: 10 },
    casual: { type: Number, default: 12 },
    earned: { type: Number, default: 15 }
  }
}, { timestamps: true });

userSchema.statics.isValidEmail = isValidEmail;

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

module.exports = mongoose.model('User', userSchema);
