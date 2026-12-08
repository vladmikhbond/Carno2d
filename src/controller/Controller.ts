import {glo, doc} from '../globals/globals.js';
import Space from '../model/Space.js';
import View from '../view/View.js';

import { getParams} from './params.js';
import { Interpreter, removeHilights} from '../model/process/Interpreter.js';
import { ProcessState } from '../model/process/Process.js';

const clearButton = <HTMLButtonElement>document.getElementById('clearButton');
const execButton = <HTMLButtonElement>document.getElementById('execButton');
const runButton = <HTMLButtonElement>document.getElementById('runButton');
const processArea = <HTMLTextAreaElement>document.getElementById('processArea');

export default class Controller 
{
    space: Space;
    view: View;
    
    timer: number | 0 = 0;
    time = 0           // такти часу
    interpreter: Interpreter

    constructor(space: Space, view: View) 
    {
        this.space = space;
        this.view = view;
        this.time = 0;
        glo.strikes = 0;
        this.interpreter = new Interpreter(space, view, this);
        
        this.addHandlers();
        this.addDataHandlers();
        this.addProcessHandlers();

        this.changeSpaceSize();
        view.draw1();
        view.draw2();
    }

    addProcessHandlers() 
    {

        clearButton.addEventListener('click', async (e) => {
            this.space.clear();
            removeHilights();
            this.interpreter.newProcess();
            this.interpreter.process!.procState = ProcessState.Pause; 
            this.time = 0;
            this.view.showTimeAndInfo(0); 
            this.view.draw1();   
        }); 

        execButton.addEventListener('click', () => {
            doc.canvas.focus();
            this.interpreter.interpret(processArea.value);
        }); 

        runButton.addEventListener('click', () => {
            if (!this.interpreter.process) 
                return;
            this.interpreter.process.procState = 1 - this.interpreter.process.procState;
        });

        processArea.addEventListener("input", (event) => {
            const lines = [
'title',
'plunger m=100, t=100, n=1000',
'scale   p=1, t=1, s=1, v=1, x=1',
'intake     v=, n=',
'compression m=,    v=',
'ignition   rate=, t=',
'expansion  m=,    v=',
'exhaust    m=,    v=', 
'isobaric   v=',
'adiabatic  m=',
'isothermic m=',
'isohoric   m=',
'run       time=',
'report ',
];
            if (event.data?.length != 1)
                return;          
            const { value, selectionStart } = processArea;
            const begOfLine = value.lastIndexOf("\n", selectionStart - 1) + 1;
            if (selectionStart - begOfLine > 5)
                return;
            const prefix = value.slice(begOfLine, selectionStart);
            const filtered = lines.filter(line => line.startsWith(prefix));
            if (filtered.length == 1) {
                let a = processArea.value.slice(0, begOfLine);
                let b = filtered[0];
                let c = processArea.value.slice(selectionStart);
                processArea.value = a + b + c;
                processArea.selectionEnd = processArea.selectionStart = a.length + b.length; 
            }

        });   
    }

    private changeSpaceSize() {
        let [w, h] = [this.space.width, this.space.height];
        document.documentElement.style.setProperty('--canvas-width', w+'px');
        document.documentElement.style.setProperty('--canvas-height', h+'px');            
        doc.canvas.height = h;
        doc.canvas.width = w;
        doc.canvas2.height = h;
        doc.canvas2.width = w;
    }

    private addHandlers() {

        // Size params changed 
        document.getElementById("sizeParams")!.addEventListener("keydown", (e: KeyboardEvent) => 
        {
            if (e.key == "Enter") {
                const size = getParams("sizeParams");
                this.space.width = size.w;
                this.space.height = size.h;
                this.changeSpaceSize();               
            }                
        }); 


        document.getElementById("helpButton")!.addEventListener("click", () => {
            window.open("help.html", "_blank")?.focus();
        });

        
        // Change visibility of gas particles
        document.getElementById("visRange")!.addEventListener("change", (e: Event) =>
        {   
            const proc = [ 1, 2, 5, 10, 25, 50, 100];
            let value: number = +(e.target as HTMLSelectElement).value;
            this.view.viz = 100 / proc[value];
            this.view.draw1();
            document.getElementById("visPercentage")!.innerHTML = proc[value]! + '%';
        });

        // Change model time speed
        document.getElementById("speedRange")!.addEventListener("change", (e: Event) =>
        {   
            let value: number = +(e.target as HTMLSelectElement).value;
            glo.msec = [40, 20, 1][value];
        });


        // Real or Ideal diagram view
        document.getElementById("prettyBox")!.addEventListener("change", (e: Event) =>
        {   
            glo.pretty = (e.target as HTMLInputElement)!.checked;
        });


        doc.canvas.addEventListener("keydown", (e: KeyboardEvent) => {
            switch (e.key) {
                case 'P': case 'p': case 'V': case 'v': case 'T': case 't': case 'S': case 's': case 'X': case 'x':
                    // маштабування тиску на PV і TV-діаграмі
                    if (this.space.plunger) {
                        this.space.plunger.scale(e.key);
                        this.view.draw2();
                    }
                    break;
                case '1': 
                    this.interpreter.process!.procState = ProcessState.Run;
                    setTimeout(() => {
                        this.interpreter.process!.procState = ProcessState.Pause;
                        this.view.draw1();
                        this.view.showTimeAndInfo(this.time);                 
                    }, 10); 
                    break;                    
                case '0':
                    // очистити журнал вимірювань
                    if (this.space.plunger) {
                        this.space.plunger.clearMeterings();
                        this.view.draw2();
                    }
                    break;
                case 'f':
                    // зафіксувати-розфіксувати поршень
                    if (this.space.plunger) {
                        this.space.plunger.fixed = !this.space.plunger.fixed;
                        this.view.draw1();
                    }
                    break;
            }
        });

        doc.canvas.addEventListener("mousedown", (e: MouseEvent) => {
            doc.canvas.focus({focusVisible: true})
        });

        doc.canvas.addEventListener("mousemove", (e: MouseEvent) => {
            if (this.space.plunger) {
                this.view.showVauesUnderMouse(this.space.plunger, e.offsetX, e.offsetY);
                this.view.draw2();
            }
        });

    } 

    // повертає серіалізовану модель у вигляді рядку JSON
    getCurrentModelAsJson(): string {
        const processArea = <HTMLTextAreaElement>document.getElementById('processArea'); 
        return JSON.stringify(processArea.value);
    }

    // оновлює модель з рядку JSON
    setCurrentModelWithJson(jsonStr: string) {
        processArea.value = JSON.parse(jsonStr);
    }

    addDataHandlers() 
    {
        const sceneSelect = <HTMLSelectElement>document.getElementById("sceneSelect");
        const sceneName = <HTMLInputElement>document.getElementById("sceneName");
        const saveSceneButton = <HTMLButtonElement>document.getElementById("saveSceneButton");
        const removeSceneButton = <HTMLButtonElement>document.getElementById("removeSceneButton");

        function fillSavedSelect() {
            const keys = Object.keys(localStorage);
            keys.sort();
            sceneSelect.innerHTML = "";
            // Add options to savedSelect element. One option for every key.
            keys.forEach((key) => {
                const option = document.createElement("option");
                option.value = key;
                option.textContent = key;
                sceneSelect.appendChild(option);
            });
        }

        // Зберегти сцену в базі даних
        //
        saveSceneButton.addEventListener("click", () => {
            if (!sceneName.value) 
                return;
            const script = this.getCurrentModelAsJson();          
            localStorage.setItem(sceneName.value, script);
            fillSavedSelect();
        });
        
        // Завантажити сцену з бази даних
        // 
        sceneSelect.addEventListener("click",   () => {
            let key = sceneSelect.selectedOptions[0].value;
            const val = localStorage.getItem(key);
            if (val) {
                this.setCurrentModelWithJson(val);
            } else {
                alert("No script");
            }
        });     
 
        // Видалити сцену з бази даних
        //
        removeSceneButton.addEventListener("click", () => {
            let key = sceneName.value;
            const val = localStorage.getItem(key);
            if (val) {
                localStorage.removeItem(key);
                fillSavedSelect();
                // Show the first scene
                if (sceneSelect.options.length > 0) {
                    sceneSelect.dispatchEvent(new Event("change"));
                }
            }

        });

        fillSavedSelect();
        this.view.draw();

    }
 
     
    step() {   
        this.time++;
        this.space.step();
        // виміри через кожні glo.metr кроків
        if (this.time % glo.metr == 0) {
            this.view.showTimeAndInfo(this.time);
            this.space.measure();
            this.view.draw2();
        }
        this.view.draw1();
    }

}

