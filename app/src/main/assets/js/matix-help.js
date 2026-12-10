/* Matix 1.2.5: "Need help?" inside Math Learn lessons.
   window.mxHelp.about(q)  -> short words about what the question is asking
   window.mxHelp.steps(q)  -> the method in steps, in words only (never the numbers or the answer)
   window.mxHelp.simple(q) -> the idea said again more simply, for "I did not understand" */
(function(){
    'use strict';
    function plain(q){
        var d=document.createElement('div');
        d.innerHTML=String((q&&q.p)||'')+' '+String((q&&q.q)||'');
        return (d.textContent||'').replace(/\s+/g,' ').trim();
    }
    function has(t,re){return re.test(t);}

    /* each guide: when it fits, what the question is about, the steps, and a simpler way to see it */
    var G={
        arith:function(t){
            if(has(t,/×|\*|\d\s*x\s*\d|\btimes\b|multipl|groups? of/i))return {
                about:'This is multiplication: the same amount, added again and again.',
                steps:['Split the bigger number into tens and ones.','Multiply the tens part by the other number.','Multiply the ones part by the other number.','Add the two results together.','Check: is your answer about the size you expected?'],
                simple:'Multiplying is quick adding. Picture rows of dots: the first number says how many rows, the second says how many dots in each row. Count all the dots.'};
            if(has(t,/÷|\/|divid|shared|share|each get/i))return {
                about:'This is division: sharing an amount into equal groups.',
                steps:['Ask: how many times does the second number fit into the first?','Count up in the times table of the number you divide by.','Stop when you reach the first number (or the closest you can get without going over).','The number of jumps you made is your answer.','Check by multiplying your answer back: you should get the first number.'],
                simple:'Dividing is fair sharing. Imagine sweets shared between friends so everyone gets the same: how many does each friend get?'};
            if(has(t,/[−–]|\d\s*-\s*\d|minus|subtract|take away|less than|difference/i))return {
                about:'This is subtraction: taking one amount away from another.',
                steps:['Write the bigger number on top, lining up ones under ones and tens under tens.','Start with the ones column and take away.','If the top digit is smaller, borrow one ten from the column on the left.','Then do the tens, then the hundreds.','Check: add your answer to the smaller number. You should get the bigger one.'],
                simple:'Taking away is counting back. Start at the first number and step back as many times as the second number says.'};
            return {
                about:'This is addition: putting amounts together.',
                steps:['Line the numbers up: ones under ones, tens under tens.','Add the ones first.','If the ones make ten or more, carry one ten into the tens column.','Add the tens, then the hundreds.','Check: your answer should be bigger than each number you added.'],
                simple:'Adding is counting on. Start at the bigger number and count forward as many steps as the smaller number.'};
        },
        frac:function(t){
            if(has(t,/bigger|larger|smaller|greater|compare/i))return {
                about:'This is comparing fractions.',
                steps:['Look at the bottom numbers.','If they are the same, the fraction with the bigger top is bigger.','If they are different, change both fractions so they have the same bottom number.','Now compare the tops.'],
                simple:'Think of pizzas cut into slices. More slices of the same size means more pizza.'};
            if(has(t,/\bof\b/i))return {
                about:'This asks for a fraction of an amount.',
                steps:['Divide the amount by the bottom number of the fraction: that is the size of one part.','Multiply that one part by the top number.','Check: a fraction smaller than one whole must give less than the amount.'],
                simple:'The bottom number says how many equal pieces to cut the amount into. The top number says how many pieces you take.'};
            if(has(t,/×|\*|\d\s*x\s*\d|\btimes\b/i))return {
                about:'This is multiplying fractions.',
                steps:['Multiply the two top numbers together.','Multiply the two bottom numbers together.','Write the new top over the new bottom.','Simplify: divide the top and the bottom by any number that goes into both.'],
                simple:'Multiplying fractions is taking a part of a part. Tops go with tops, bottoms go with bottoms.'};
            if(has(t,/÷|divid/i))return {
                about:'This is dividing fractions.',
                steps:['Keep the first fraction as it is.','Change the divide sign into a multiply sign.','Flip the second fraction upside down.','Now multiply tops together and bottoms together.','Simplify if you can.'],
                simple:'Dividing by a fraction asks how many of those pieces fit. The trick is keep, change, flip, then multiply.'};
            return {
                about:'This is adding or taking away fractions.',
                steps:['Look at the bottom numbers. Are they the same?','If they are, keep that bottom number and add (or take away) only the top numbers.','If they are not, find a bottom number both can turn into and change both fractions to it.','Then add (or take away) the tops.','Simplify the answer if the top and bottom share a number that divides both.'],
                simple:'You can only add pieces of the same size. The bottom number is the size of the pieces, so make it the same first, then count the pieces.'};
        },
        dec:function(t){
            if(has(t,/%|percent/i))return {
                about:'This is about percentages: parts out of a hundred.',
                steps:['Find ten percent first: divide the amount by ten.','Find five percent if you need it: halve the ten percent.','Find one percent if you need it: divide the amount by a hundred.','Build the percentage you want by adding these pieces.','For a discount, take your answer away from the starting amount.'],
                simple:'Percent means out of a hundred. If the amount were split into a hundred tiny equal parts, the percentage tells you how many parts to take.'};
            return {
                about:'This is working with decimals.',
                steps:['Write the numbers so the decimal points sit exactly under each other.','Fill any empty places after the point with zeros.','Add or take away as if they were whole numbers.','Put the decimal point in your answer straight below the others.'],
                simple:'The decimal point keeps whole numbers on the left and parts of a whole on the right. Keep the points lined up and it works like normal adding.'};
        },
        neg:function(t){
            if(has(t,/×|\*|÷|\d\s*x\s*\d|\btimes\b|divid/i))return {
                about:'This is multiplying or dividing with negative numbers.',
                steps:['Ignore the signs and work out the answer with plain numbers.','Now look at the signs of the two numbers.','If the signs are the same, the answer is positive.','If the signs are different, the answer is negative.'],
                simple:'Same signs make a plus. Different signs make a minus.'};
            return {
                about:'This is adding or taking away with negative numbers.',
                steps:['Picture a number line, or a thermometer.','Find the first number on it.','Adding a positive number moves you up (to the right).','Taking away a positive number moves you down (to the left).','Two minus signs next to each other become a plus, so you move up.'],
                simple:'Think of temperature. Below zero is just colder. Adding warms you up, taking away cools you down.'};
        },
        ops:function(){return {
            about:'This is order of operations: which part to work out first.',
            steps:['Work out anything inside brackets first.','Then do powers (squares and cubes).','Then multiply and divide, going from left to right.','Then add and take away, going from left to right.','Rewrite the whole line after each step so you do not lose track.'],
            simple:'Maths has a queue. Brackets go first, then powers, then times and divide, and plus and minus go last.'};},
        alg:function(t){
            var sides=t.split('='),both=sides.length===2&&/\d*x\b/i.test(sides[0].replace(/^.*?:/,''))&&/\d*x\b/i.test(sides[1]);
            if(both)return {
                about:'This is an equation with x on both sides.',
                steps:['Find the side with fewer x’s and take that many x’s away from both sides.','Now x is only on one side.','Move the plain number away from the x side: do the opposite (add or take away) on both sides.','Divide both sides by the number in front of x.','Check: put your answer in place of x. Both sides should come out the same.'],
                simple:'An equation is a balance. Whatever you do to one side, do to the other, until x is alone on one side.'};
            return {
                about:'This is an equation: find the value of the letter.',
                steps:['Look at what is being done to x.','Undo the adding or taking away first: do the opposite on both sides.','Then undo the multiplying or dividing: do the opposite on both sides.','x is now on its own, and the other side is your answer.','Check: put your answer in place of x and see if it works.'],
                simple:'Think of x as a hidden number in a box. Undo each thing that happened to it, last thing first, to unwrap the box.'};
        },
        geo:function(t){
            if(has(t,/circumference/i))return {
                about:'This is the distance around a circle.',
                steps:['Find the radius (centre to edge).','Double it to get the diameter (edge to edge through the centre).','Multiply the diameter by pi.'],
                simple:'Going once around a circle is always a bit more than three times its width.'};
            if(has(t,/circle/i)&&has(t,/area/i))return {
                about:'This is the space inside a circle.',
                steps:['Find the radius (centre to edge).','Multiply the radius by itself.','Multiply that by pi.','Write the answer in square units.'],
                simple:'Area is how much paint covers the circle. It grows with the radius times the radius.'};
            if(has(t,/triangle/i)&&has(t,/area/i))return {
                about:'This is the area of a triangle.',
                steps:['Find the base and the height (the height goes straight up from the base).','Multiply the base by the height.','Halve the result.'],
                simple:'A triangle is half of a rectangle. Work out the rectangle around it, then take half.'};
            if(has(t,/area/i))return {
                about:'This is area: the space inside a shape.',
                steps:['Find the length and the width.','Multiply them together.','Write the answer in square units.'],
                simple:'Area is how many unit squares fit inside, like floor tiles.'};
            if(has(t,/perimeter/i))return {
                about:'This is perimeter: the distance all the way around a shape.',
                steps:['List every side of the shape.','If some sides are equal, write each one out anyway.','Add all the sides together.'],
                simple:'Perimeter is the length of a fence that goes all the way round.'};
            if(has(t,/\bangles?\b|°/i))return {
                about:'This is about angles.',
                steps:['Remember what the angles add up to: in a triangle they make half a full turn, and on a straight line they make half a full turn too.','Add the angles you already know.','Take that total away from what they should add up to.'],
                simple:'The missing angle is whatever is left over to complete the shape’s total.'};
            if(has(t,/hypotenuse|pythag|right.angled|longest side/i))return {
                about:'This is Pythagoras: sides of a right-angled triangle.',
                steps:['Square each of the two shorter sides (multiply each by itself).','Add those two squares.','Take the square root: that is the longest side.'],
                simple:'On a right-angled triangle the two short sides, squared and added, make the long side squared.'};
            if(has(t,/volume/i))return {
                about:'This is volume: the space inside a solid.',
                steps:['Find the length, the width and the height.','Multiply all three together.','Write the answer in cubic units.'],
                simple:'Volume is how many little cubes fit inside the box.'};
            return {
                about:'This is a shape question.',
                steps:['Draw the shape and label what you know.','Decide whether you need the inside (area) or the outside edge (perimeter).','Use the matching rule.','Check your units.'],
                simple:'Sketch it first. Seeing the shape makes the rule easier to pick.'};
        },
        pow:function(t){
            if(has(t,/√|root/i))return {
                about:'This is a square root.',
                steps:['Ask: which number, multiplied by itself, makes this number?','Try a guess and multiply it by itself.','If it is too big, try smaller; if too small, try bigger.','Stop when it matches exactly.'],
                simple:'A square root goes backwards: from the size of a square, find the length of its side.'};
            if(has(t,/³|cube/i))return {
                about:'This is a cube: a number multiplied by itself three times.',
                steps:['Multiply the number by itself.','Multiply that result by the number again.'],
                simple:'A cube is the number of little blocks in a big block that is the same length on every side.'};
            return {
                about:'This is a power: multiplying a number by itself.',
                steps:['Look at the small raised number: it says how many times the number is used.','Write the number out that many times with multiply signs between.','Multiply them one step at a time.'],
                simple:'A square is a number times itself. Picture a square of dots with that many on each side.'};
        },
        stat:function(t){
            if(has(t,/median/i))return {
                about:'This is the median: the middle value.',
                steps:['Write the numbers in order from smallest to largest.','Cross off one from each end, again and again.','The one left in the middle is the median.','If two are left, find the number halfway between them.'],
                simple:'Line everyone up by height. The median is the person standing in the middle.'};
            if(has(t,/mode|most (often|common)/i))return {
                about:'This is the mode: the most common value.',
                steps:['Look at each number in the list.','Count how many times each one appears.','The one that appears most often is the mode.'],
                simple:'The mode is the most popular answer, the one you see the most.'};
            if(has(t,/range/i))return {
                about:'This is the range: how spread out the numbers are.',
                steps:['Find the biggest number.','Find the smallest number.','Take the smallest away from the biggest.'],
                simple:'The range is the gap between the highest and the lowest.'};
            if(has(t,/missing|total/i))return {
                about:'This uses the mean to find a missing or total value.',
                steps:['Multiply the mean by how many numbers there are: that is the total.','Add up the numbers you already know.','Take that away from the total: what is left is the missing number.'],
                simple:'The mean is a fair share. Fair share times the number of people gives everything shared.'};
            return {
                about:'This is the mean: the average, or fair share.',
                steps:['Add all the numbers together.','Count how many numbers there are.','Divide the total by that count.'],
                simple:'If everyone put their amounts together and shared them out equally, the mean is what each person would get.'};
        }
    };
    var VIDEO={
        about:'This question is about the video you just watched.',
        steps:['Read the question slowly and find the key word.','Think back to the example in the video that used that word.','Cross out the answers that cannot be right.','Choose from what is left, then check it makes sense.'],
        simple:'Open the video again and watch the part that matches the question’s key word.'
    };
    function guide(q){
        if(!q)return VIDEO;
        if(q.vid)return VIDEO;
        var f=G[q.t];
        return f?f(plain(q)):VIDEO;
    }
    /* the help must never give away numbers */
    function noDigits(s){return String(s).replace(/\d+([.,]\d+)?/g,'').replace(/\s{2,}/g,' ');}
    window.mxHelp={
        about:function(q){return noDigits(guide(q).about);},
        steps:function(q){return guide(q).steps.map(noDigits);},
        simple:function(q){return noDigits(guide(q).simple);}
    };
})();
