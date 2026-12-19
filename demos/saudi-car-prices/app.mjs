import {predict, validate} from './predict.mjs';
const $ = selector => document.querySelector(selector);
const labels = {Make:'Make',Type:'Model',Year:'Model year',Engine_Size:'Engine size (L)',Mileage:'Mileage (km)',Origin:'Specification origin',Color:'Colour',Options:'Trim / options',Fuel_Type:'Fuel type',Gear_Type:'Transmission',Region:'Region'};
const order = ['Make','Type','Year','Engine_Size','Mileage','Region','Origin','Gear_Type','Fuel_Type','Options','Color'];
const money = number => `SAR ${Math.round(number).toLocaleString('en-US')}`;
let model;

function clearResult(){ $('#result').hidden=true;$('#empty-result').hidden=false; }
function populate(select, options, selected){
  select.replaceChildren(...options.map(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;return option;}));
  if(options.includes(selected)) select.value=selected;
}
function reset(){
  for(const name of order){const field=document.getElementById(name);if(name==='Type')continue;field.value=model.schema.example[name];}
  populate($('#Type'),model.schema.model_pairs[$('#Make').value],model.schema.example.Type);
  $('#form-error').hidden=true;clearResult();
}

try{
  const response=await fetch('./model.json');if(!response.ok)throw new Error('Model download failed.');model=await response.json();
  for(const name of order){
    const label=document.createElement('label');label.htmlFor=name;
    const caption=document.createElement('span');caption.textContent=labels[name];label.append(caption);
    const numeric=model.schema.numeric.includes(name),field=document.createElement(numeric?'input':'select');field.id=name;field.name=name;field.required=true;
    if(numeric){field.type='number';field.inputMode=name==='Engine_Size'?'decimal':'numeric';field.step=name==='Engine_Size'?'0.1':'1';const [low,high]=model.schema.ranges[name];field.min=low;field.max=high;}
    else populate(field,name==='Type'?model.schema.model_pairs[model.schema.example.Make]:model.schema.options[name],model.schema.example[name]);
    label.append(field);$('#fields').append(label);
  }
  $('#Make').addEventListener('change',()=>populate($('#Type'),model.schema.model_pairs[$('#Make').value]));
  $('#car-form').addEventListener('input',clearResult);$('#car-form').addEventListener('change',clearResult);
  $('#car-form').addEventListener('submit',event=>{
    event.preventDefault();const row={};for(const name of order){const raw=document.getElementById(name).value;row[name]=model.schema.numeric.includes(name)&&raw!==''?Number(raw):raw;}
    const errors=validate(model,row);$('#form-error').hidden=errors.length===0;
    if(errors.length){$('#form-error').textContent=errors.join(' ');clearResult();return;}
    const result=predict(model,row);if(!Number.isFinite(result)){ $('#form-error').hidden=false;$('#form-error').textContent='Unable to estimate this combination. Please try another example.';return;}
    $('#price').textContent=money(result);$('#vehicle-summary').textContent=`${row.Make} ${row.Type} · ${row.Year} · ${row.Mileage.toLocaleString('en-US')} km`;
    $('#empty-result').hidden=true;$('#result').hidden=false;
  });
  $('#reset').addEventListener('click',reset);reset();
  $('#mae').textContent=money(model.evaluation.MAE_SAR);$('#test-size').textContent=model.test_rows.toLocaleString('en-US');
  const table=document.createElement('table'),head=document.createElement('tr');
  for(const title of ['Input','Observed development range']){const th=document.createElement('th');th.textContent=title;head.append(th);}table.append(head);
  for(const name of model.schema.numeric){const tr=document.createElement('tr');for(const text of [labels[name],model.schema.ranges[name].map(n=>n.toLocaleString('en-US')).join(' – ')]){const td=document.createElement('td');td.textContent=text;tr.append(td);}table.append(tr);}$('#coverage').append(table);
  $('#loading').hidden=true;$('#car-form').hidden=false;
}catch(error){$('#loading').textContent='The model could not be loaded. Please refresh the page or try again shortly.';console.error(error);}
