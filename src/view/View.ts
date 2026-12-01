import {glo, doc} from '../globals/globals.js';
import Space from '../model/Space.js';
import Ball from '../model/Ball.js';
import Line from '../model/Line.js';
import {Heater} from '../model/Heater.js';
import {Plunger, PlungerMetering} from '../model/Plunger.js';

export default class View 
{
    space: Space;
    ctx: CanvasRenderingContext2D;
    ctx2: CanvasRenderingContext2D;

    viz = 10           // малювати кожну viz-ту частку

    constructor(space: Space) {
        this.space = space;
        this.ctx = (doc.canvas).getContext("2d")!;             
        this.ctx2 = (doc.canvas2).getContext("2d")!;             
    }

//#region Canvas1  

    draw1() {   
        const ctx = this.ctx;
        const space = this.space;
        ctx.clearRect(0, 0, doc.canvas.width, doc.canvas.height);
        
        // balls - малює не всі частки
        for (const ball of space.balls()) {    
            if (ball.id % this.viz == 0) {
                this.ctx.fillStyle = ball.c;
                this.ctx.fillRect(ball.x - 1, ball.y - 1, 2, 2);
            }
        }

        // lines
        for (const line of space.lines()) { 
            this.drawLine(line);
        }

        // devices
        for (const dev of space.devices()) {
            if (dev instanceof Heater) {
               this.drawHeater(dev);  
            }
        }  
    }

    drawLine(line: Line) {
        const ctx = this.ctx;
        // the line is a plunger 
        let plun = line as Plunger;                 
        if (plun instanceof Plunger) 
        {
            this.drawPlungerPayload(plun);

            // top & bottom marks
            ctx.strokeStyle = plun.c; 
            ctx.strokeRect(plun.x1, plun.top, 5, 0.1)
            ctx.strokeRect(plun.x2 - 5, plun.top, 5, 0.1)
            ctx.strokeRect(plun.x1, plun.bottom, 5, 0.1)
            ctx.strokeRect(plun.x2 - 5, plun.bottom, 5, 0.1) 
            if (plun.fixed) {
                ctx.strokeRect(plun.x1 - 3, plun.y1 - 3, 6, 6);
                ctx.strokeRect(plun.x2 - 3, plun.y1 - 3, 6, 6);
            }           
        }

        // line & plunger
        ctx.lineCap = "round";
        ctx.strokeStyle = line.c; 
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(line.x1, line.y1);
        ctx.lineTo(line.x2, line.y2);
        // the line is plunger
        if (line instanceof Plunger) {
            ctx.moveTo(line.x1, line.y1 - 6);
            ctx.lineTo(line.x2, line.y2 - 6);
            ctx.moveTo(line.x1, line.y1 - 3);
            ctx.lineTo(line.x2, line.y2 - 3);
        }
        ctx.stroke();
    }
    drawPlungerPayload(plun: Plunger) {
        let {x, y, w, h} = plun.getPayloadRect();
            
        const ctx = this.ctx;
        // body of kettlebell
        ctx.fillStyle = "#000A";

        ctx.beginPath();
        ctx.fillRect(x, y, w, h);
        ctx.ellipse(x + w/2, y, w/2, h/4, 0, 0, 3.1416, true);
        ctx.fill();

        // transparent hole under handle
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x + w/2, y, w/4, h/8, 0, 0, 2*3.1416);
        ctx.clip();
        ctx.clearRect(x + w/2 - w/4, y - h/8, w/2, h/4);
        ctx.restore();

        // text
        ctx.fillStyle = "white";
        ctx.fillText(plun.m.toFixed(0), x + w/2 - 10, y + h - 16);    
    }


    drawBall(ball: Ball) {
        const x = ball.x, y = ball.y;
        const ctx = this.ctx;
        ctx.fillStyle = ball.c;

        if (ball.r <= 5) {
            ctx.fillRect(x - 1, y - 2, 2, 4);
            ctx.fillRect(x - 2, y - 1, 4, 2);
            return;
        }
        ctx.beginPath();
        ctx.strokeStyle = ball.c;
        ctx.arc(x, y, ball.r, 0, Math.PI * 2);
        if (ball.r > 5) {
            ctx.lineWidth = 1;
            ctx.moveTo(x, y);
            ctx.lineTo(x + ball.vx, y + ball.vy);
        }
        ctx.stroke();
    } 

    drawHeater(device: Heater) 
    {
        const ctx = this.ctx;
        // color
        if (device.rate > 1) {
            ctx.strokeStyle = '#ff0000';
            ctx.fillStyle = '#ff000016'
        } else {
            ctx.strokeStyle = '#0000ff';
            ctx.fillStyle = '#0000ff16';
        }           

        // rectangle       
        ctx.fillRect(device.x1, device.y1, device.x2 - device.x1, device.y2 - device.y1);

        // device text
        ctx.fillStyle = ctx.strokeStyle;  
        ctx.fillText(`E = ${device.erg.toFixed(0)}`, device.x1 + 80, device.y2 + 20);                          
    }

//#endregion Canvas1    
 
//#region Canvas2

    draw2() {
        const ctx = this.ctx2;
        ctx.clearRect(0, 0, doc.canvas2.width, doc.canvas2.height);
        // grid
        this.drawGrayGrid2();

        // the 1-st plunger if exists
        let plunger = this.space.plungers[0];
        if (plunger) {
            this.drawPlungerMeters(plunger)
        }   
    }

        drawGrayGrid2() {
        const ctx = this.ctx2;
        ctx.strokeStyle = 'gray'; 
        ctx.lineWidth = 0.1;
        let step = this.space.cell;

        ctx.beginPath();
        // Горизонтальні лінії
        for (let y = step; y < this.space.height; y += step) {
            ctx.moveTo(0, y);
            ctx.lineTo(this.space.width, y);
        }
        // Вертикальні лінії
        for (let x = step; x < this.space.width; x += step) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.space.height);
        } 
        ctx.stroke();   
    }


    drawPlungerMeters(plun: Plunger) {
        
        if (plun.meterings.length < 2) {
            return;
        }

        const ctx = this.ctx2;
       
        ctx.font = "normal 12px Arial";
        const [X, Y, W, H] = xywh(plun);

        // scales        
        [plun.scales.p, plun.scales.t, plun.scales.s, plun.scales.v, plun.scales.x].forEach((v, i) => {
            ctx.fillStyle = ['red', 'black', 'green', 'gray', 'gray'][i];
            let x = X + W - 60;
            let y = Y + 13 * (i + 1);
            ctx.fillText(`${'PTSVX'[i]} = ${v.toFixed(1)}`, x, y);
        })
        
        let meterings = plun.meterings.slice(1);
        let first = meterings[0];
        let last = meterings[meterings.length - 1];             

        // PTSVX diagrams 
        ctx.lineWidth = plun.scales.w;
        if (plun.scales.p > 0) diagram(3, 0, 'red');    // VP
        if (plun.scales.t > 0) diagram(3, 1, 'black');  // VT
        if (plun.scales.s > 0) diagram(4, 2, 'green');  // XS
           
        // params as text
        ctx.fillStyle = 'black';
        let summa = this.space.givenHeat - this.space.takenHeat - plun.u + plun.loss
        ctx.fillText(`Q+: ${this.space.givenHeat.toFixed(1)}  Q-: ${this.space.takenHeat.toFixed(1)}  ` +
                     `A: ${plun.u.toFixed(1)}  Los: ${plun.loss.toFixed(1)}   Σ: ${summa.toFixed(1)}`, X, 14);
        ctx.fillText(`V: ${last.v.toFixed(0)}  P: ${last.p.toFixed(3)}  T: ${last.t.toFixed(1)}  S: ${last.s.toFixed(1)}`, 
                      X, 28);
                      
        // valuesUnderMouse
        const width = this.ctx2.measureText(this.valuesUnderMouse).width + 20;
        this.ctx2.clearRect(X, 28, width, 14);
        this.ctx2.fillText(this.valuesUnderMouse, X, 42);            

        //------------inner functions -----------------
        function getScaled(metering: PlungerMetering) {
            let p = Y + H - (metering.p / 10 * H) * plun.scales.p;
            let t = Y + H - (metering.t / 3000 * H) * plun.scales.t;
            let s = Y + H/2 - (metering.s / 300 * H) * plun.scales.s;
            let v = X + (metering.v / H) * plun.scales.v;
            let x = X + (metering.t / 300 * W) * plun.scales.x;
            
            return [p, t, s, v, x];    
        }


        function diagram(xIdx: number, yIdx: number, color: string) {
            ctx.strokeStyle = color;
            ctx.beginPath();
            let ptsvx = getScaled(first);
            ctx.moveTo(ptsvx[xIdx], ptsvx[yIdx]);
            for(let m of meterings) {
                ptsvx = getScaled(m);
                ctx.lineTo(ptsvx[xIdx], ptsvx[yIdx]);
            }
            ptsvx = getScaled(last);
            // draw marker
            let x = ptsvx[xIdx], y = ptsvx[yIdx];
            ctx.strokeRect(x - 2, y - 2, 5, 5);

            ctx.stroke();
        }    
    }

    private valuesUnderMouse = "";

    showVauesUnderMouse(plun: Plunger, x: number, y: number) {
        const [p, t, s, v] = ptsvUnderMouse(plun, x, y);
        const [X, _] = xywh(plun);
        this.valuesUnderMouse = `V: ${v.toFixed(0)}  P: ${p.toFixed(3)}  T: ${t.toFixed(1)}  S: ${s.toFixed(1)}`;
    }
//#endregion Canvas2

//#region Gray Zone

    showWord(word: string) {
        const ctx = this.ctx;
        ctx.save();
        ctx.fillStyle = "gray";
        ctx.font = "bold 40px sans-serif";
        ctx.fillText(word, doc.canvas.width/2, doc.canvas.height/2);
        ctx.restore();
    }

//#endregion Gray Zone

//#region DOM

    showTimeAndInfo(time: number) {
        const info = <HTMLSpanElement>document.getElementById("info");
        let strikes = this.space.N ? (glo.strikes * 100 / this.space.N).toFixed(1) : "0";
        info.innerHTML = `T=${time} &nbsp;&nbsp; N=${this.space.N}, &nbsp;&nbsp; strikes=${strikes}%`;
    } 

    // Eq = A/Q, E -теоретично
    report(who: string, Eq: number, E: number) {

        let info = `\n${who}\t${Eq}\t${E}`;
        doc.scriptArea.value += info;
    }
//#endregion DOM

}

//#region auxilary funcs

function ptsvUnderMouse(plun: Plunger, x: number, y: number ) 
{
    const [X, Y, W, H] = xywh(plun);

    let v = (x - X) / plun.scales.v * H;
    let p = (Y + H - y) / plun.scales.p / H * 10
    let t = (Y + H - y) / plun.scales.t / H * 3000
    let s = (Y + H/2 - y) / plun.scales.s / H * 300
    let x_ = (x - X) / plun.scales.x * 300 * W;

    return [p, t, s, v];
}

function xywh(plun:Plunger) {
    let x = plun.x2 + 40;
    let y = plun.top;
    let w = doc.canvas2.width - plun.x2 - 40;
    let h = plun.realBottom - plun.top; 
    return [x, y, w, h];
}

//#endregion auxilary funcs